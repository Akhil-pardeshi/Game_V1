package com.gamev1.dimflats;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;

/** Shows the game's page full screen. Every file comes from the app itself, so it works without internet. */
public class MainActivity extends Activity {
  static final String HOST = "appassets.androidplatform.net"; // a name set aside for files inside apps
  static final String START = "https://" + HOST + "/index.html";
  FrameLayout root;
  WebView web;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    Window w = getWindow();
    w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) { // use the whole screen, and keep the page clear of the camera hole below
      WindowManager.LayoutParams p = w.getAttributes();
      p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      w.setAttributes(p);
    }
    root = new FrameLayout(this);
    root.setBackgroundColor(0xff1d1b1c);
    root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
        if (Build.VERSION.SDK_INT >= 30) {
          Insets c = in.getInsets(WindowInsets.Type.displayCutout());
          v.setPadding(c.left, c.top, c.right, c.bottom);
          return WindowInsets.CONSUMED;
        }
        if (Build.VERSION.SDK_INT >= 28 && in.getDisplayCutout() != null)
          v.setPadding(in.getDisplayCutout().getSafeInsetLeft(), in.getDisplayCutout().getSafeInsetTop(), in.getDisplayCutout().getSafeInsetRight(), in.getDisplayCutout().getSafeInsetBottom());
        return in.consumeSystemWindowInsets();
      }
    });
    setContentView(root);
    open();
    fullScreen();
  }

  void open() {
    web = new WebView(this);
    web.setBackgroundColor(0xff1d1b1c);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(new View.OnLongClickListener() { // no text selection in a game
      @Override public boolean onLongClick(View v) { return true; }
    });
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true); // the walk, fights and upgrades are saved here
    s.setTextZoom(100); // the screens are laid out for this size
    s.setSupportZoom(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.addJavascriptInterface(new Bridge(), "AndroidApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return file(r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { // low on memory: load it again, the walk is saved
        root.removeView(v); v.destroy(); open(); return true;
      }
    });
    root.addView(web, new FrameLayout.LayoutParams(-1, -1));
    web.loadUrl(START);
  }

  WebResourceResponse file(Uri u) {
    String path = u.getPath();
    if (HOST.equals(u.getHost()) && path != null && path.length() > 1) try {
      InputStream in = getAssets().open("page" + path);
      return new WebResourceResponse(type(path), path.endsWith(".webp") || path.endsWith(".woff2") ? null : "utf-8", in);
    } catch (IOException e) { /* not one of our files */ }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
  }

  static String type(String p) {
    return p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css"
      : p.endsWith(".webp") ? "image/webp" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
  }

  @SuppressWarnings("deprecation") void fullScreen() {
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      WindowInsetsController c = getWindow().getInsetsController();
      if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
    } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
      | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) fullScreen(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }

  /** Back closes what is open on the page. With nothing open, the app goes to the background. */
  @SuppressWarnings("deprecation") @Override public void onBackPressed() {
    web.evaluateJavascript("window.App ? App.back() : false", new android.webkit.ValueCallback<String>() {
      @Override public void onReceiveValue(String used) { if (!"true".equals(used)) moveTaskToBack(true); }
    });
  }

  class Bridge {
    @JavascriptInterface public void share(final String text) {
      runOnUiThread(new Runnable() { @Override public void run() {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, "Dim Flats play records").putExtra(Intent.EXTRA_TEXT, text);
        startActivity(Intent.createChooser(i, "Share play records"));
      } });
    }
  }
}
