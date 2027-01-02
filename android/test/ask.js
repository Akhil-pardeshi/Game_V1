// ask.js <port> <expression>: asks the page inside the app, through the WebView's own debugging port, and prints the answer.
// The port is open only on test builds of Android, such as the emulator's. Plain sockets, because Chromium refuses clients that send an Origin.
const http = require('http'), [port, expression] = process.argv.slice(2), stop = why => { console.error(why); process.exit(1); };
setTimeout(() => stop('no answer'), 8000);
http.get({ host: '127.0.0.1', port, path: '/json', headers: { Host: 'localhost' } }, r => {
  let all = ''; r.on('data', d => all += d); r.on('end', () => {
    const page = JSON.parse(all).find(p => p.type === 'page'); if (!page) stop('no page');
    const up = http.request({ host: '127.0.0.1', port, path: new URL(page.webSocketDebuggerUrl).pathname, headers: { Host: 'localhost', Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': 13, 'Sec-WebSocket-Key': Buffer.alloc(16, 1).toString('base64') } });
    up.on('response', r => stop('refused ' + r.statusCode)).on('error', e => stop(e.message)).end();
    up.on('upgrade', (_, s, head) => {
      const say = Buffer.from(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
      const size = Buffer.alloc(4); size[0] = 0x81; size[1] = 0x80 | 126; size.writeUInt16BE(say.length, 2); s.write(Buffer.concat([size, Buffer.alloc(4), say])); // a mask of zeros
      let got = head; const read = () => {
        if (got.length < 4) return; let n = got[1] & 127, at = 2; if (n === 126) { n = got.readUInt16BE(2); at = 4; } else if (n === 127) { if (got.length < 10) return; n = Number(got.readBigUInt64BE(2)); at = 10; }
        if (got.length < at + n) return; const { result } = JSON.parse(got.subarray(at, at + n)); if (!result || result.exceptionDetails) stop(JSON.stringify(result)); console.log(result.result.value ?? ''); process.exit(0);
      };
      s.on('data', d => { got = Buffer.concat([got, d]); read(); }); read();
    });
  });
}).on('error', e => stop(e.message));
