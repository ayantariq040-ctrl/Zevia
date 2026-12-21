#!/usr/bin/env python3
# Lexi Android project generator. GitHub Actions isay chalakar APK banata hai.
import os, shutil, base64, struct, zlib

OUT = 'lexi-android'
PKG = 'pk.lexi.app'
# Phone-control (Accessibility) ON/OFF. Play Protect agar app block kare to False kar dein.
ENABLE_A11Y = False
ASSET_FILES = ['admin-index.html', 'admin-manifest.json', 'admin-skills.js', 'avatar.jpg', 'admin-hero.png', 'admin-icon-192.png', 'admin-icon-512.png']

def w(path, text, mode='w'):
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    if mode == 'wb':
        open(full, 'wb').write(text)
    else:
        open(full, 'w', encoding='utf8').write(text)

if os.path.isdir(OUT):
    shutil.rmtree(OUT)

w('settings.gradle', '''pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); mavenCentral() }
}
rootProject.name = 'Lexi'
include ':app'
''')
w('build.gradle', '''plugins {
    id 'com.android.application' version '8.5.2' apply false
}
''')
w('gradle.properties', '''org.gradle.jvmargs=-Xmx2g -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
''')
w('app/build.gradle', '''plugins {
    id 'com.android.application'
}

android {
    namespace 'pk.lexi.app'
    compileSdk 34

    defaultConfig {
        applicationId 'pk.lexi.app'
        minSdk 29
        targetSdk 34
        versionCode 1
        versionName '1.0'
    }

    signingConfigs {
        lexi {
            storeFile file('lexi.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }

    buildTypes {
        debug {
            signingConfig signingConfigs.lexi
        }
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

dependencies {
    implementation 'androidx.webkit:webkit:1.11.0'
}
''')
w('app/lexi.keystore', base64.b64decode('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'), 'wb')

w('app/src/main/AndroidManifest.xml', '''<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.CALL_PHONE" />
    <uses-permission android:name="android.permission.SEND_SMS" />
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="com.android.alarm.permission.SET_ALARM" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.WRITE_SETTINGS" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

    <uses-feature android:name="android.hardware.telephony" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
        <intent>
            <action android:name="android.speech.RecognitionService" />
        </intent>
        <intent>
            <action android:name="android.intent.action.TTS_SERVICE" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Zevia"
        android:theme="@android:style/Theme.DeviceDefault.NoActionBar"
        android:usesCleartextTraffic="false">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout|uiMode"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".LexiA11y"
            android:exported="true"
            android:label="Zevia"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/lexi_a11y" />
        </service>
    </application>
</manifest>
''')

w('app/src/main/res/xml/lexi_a11y.xml', '''<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagReportViewIds|flagRetrieveInteractiveWindows|flagIncludeNotImportantViews"
    android:canRetrieveWindowContent="true"
    android:canPerformGestures="true"
    android:description="@string/a11y_desc"
    android:notificationTimeout="100" />
''')

w('app/src/main/res/values/strings.xml', '''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="a11y_desc">Lexi aap ke kehne par screen padhti hai aur tap, typing aur scroll karti hai. Password, paisa aur delete wale kaam kabhi nahi karti.</string>
</resources>
''')

w('app/src/main/java/pk/lexi/app/LexiA11y.java', r'''package pk.lexi.app;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.content.Intent;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

public class LexiA11y extends AccessibilityService {
    static volatile LexiA11y inst;

    private static final Pattern DENY = Pattern.compile(
            "\\b(pay|payment|pay now|transfer|purchase|buy|buy now|send money|delete|uninstall|factory reset|erase|remove account|confirm order|place order|checkout|donate|subscribe|bhejo paisa)\\b");

    @Override
    protected void onServiceConnected() {
        inst = this;
        super.onServiceConnected();
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
    }

    @Override
    public void onInterrupt() {
    }

    @Override
    public boolean onUnbind(Intent intent) {
        inst = null;
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        inst = null;
        super.onDestroy();
    }

    // ---------- screen reading ----------
    static String dump() {
        LexiA11y s = inst;
        if (s == null) {
            return "NOSERVICE";
        }
        AccessibilityNodeInfo r = s.getRootInActiveWindow();
        if (r == null) {
            return "EMPTY";
        }
        String pkg = String.valueOf(r.getPackageName());
        StringBuilder sb = new StringBuilder();
        sb.append("APP:").append(pkg);
        if ("pk.lexi.app".equals(pkg)) {
            sb.append(" (ye Lexi khud hai: pehle koi doosri app kholo ya home dabao)");
        }
        sb.append("\n");
        int[] n = {0};
        walk(r, sb, n, 0);
        return sb.toString();
    }

    private static void walk(AccessibilityNodeInfo node, StringBuilder sb, int[] n, int depth) {
        if (node == null || n[0] > 80 || sb.length() > 3800 || depth > 40) {
            return;
        }
        if (!node.isVisibleToUser()) {
            return;
        }
        CharSequence t = node.getText();
        CharSequence d = node.getContentDescription();
        CharSequence h = Build.VERSION.SDK_INT >= 26 ? node.getHintText() : null;
        String label = "";
        if (node.isPassword()) {
            label = "[password field]";
        } else if (t != null && t.length() > 0) {
            label = t.toString();
        } else if (d != null && d.length() > 0) {
            label = d.toString();
        } else if (h != null && h.length() > 0) {
            label = h.toString();
        }
        boolean edit = node.isEditable();
        boolean click = node.isClickable();
        boolean scroll = node.isScrollable();
        if (label.length() > 0 || edit || scroll) {
            if (label.length() > 70) {
                label = label.substring(0, 70);
            }
            label = label.replace("\n", " ");
            StringBuilder f = new StringBuilder();
            if (click) {
                f.append('C');
            }
            if (edit) {
                f.append('E');
            }
            if (scroll) {
                f.append('S');
            }
            sb.append("- [").append(f).append("] ").append(label).append("\n");
            n[0]++;
        }
        int c = node.getChildCount();
        for (int i = 0; i < c; i++) {
            walk(node.getChild(i), sb, n, depth + 1);
        }
    }

    // ---------- helpers ----------
    private static void collect(AccessibilityNodeInfo node, String q, List<AccessibilityNodeInfo> out, int depth) {
        if (node == null || depth > 40 || out.size() > 30) {
            return;
        }
        if (node.isVisibleToUser() && !node.isPassword()) {
            String a = node.getText() == null ? "" : node.getText().toString().toLowerCase(Locale.ROOT);
            String b = node.getContentDescription() == null ? "" : node.getContentDescription().toString().toLowerCase(Locale.ROOT);
            String c = (Build.VERSION.SDK_INT >= 26 && node.getHintText() != null) ? node.getHintText().toString().toLowerCase(Locale.ROOT) : "";
            if (a.contains(q) || b.contains(q) || c.contains(q)) {
                out.add(node);
            }
        }
        int cc = node.getChildCount();
        for (int i = 0; i < cc; i++) {
            collect(node.getChild(i), q, out, depth + 1);
        }
    }

    private static String labelOf(AccessibilityNodeInfo n) {
        String a = n.getText() == null ? "" : n.getText().toString();
        String b = n.getContentDescription() == null ? "" : n.getContentDescription().toString();
        return (a + " " + b).toLowerCase(Locale.ROOT);
    }

    private static AccessibilityNodeInfo findEditable(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 40) {
            return null;
        }
        if (node.isVisibleToUser() && node.isEditable()) {
            return node;
        }
        int c = node.getChildCount();
        for (int i = 0; i < c; i++) {
            AccessibilityNodeInfo r = findEditable(node.getChild(i), depth + 1);
            if (r != null) {
                return r;
            }
        }
        return null;
    }

    private static AccessibilityNodeInfo findScrollable(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 40) {
            return null;
        }
        if (node.isVisibleToUser() && node.isScrollable()) {
            return node;
        }
        int c = node.getChildCount();
        for (int i = 0; i < c; i++) {
            AccessibilityNodeInfo r = findScrollable(node.getChild(i), depth + 1);
            if (r != null) {
                return r;
            }
        }
        return null;
    }

    private boolean gestureTap(int x, int y) {
        Path p = new Path();
        p.moveTo(x, y);
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p, 0, 80));
        return dispatchGesture(b.build(), null, null);
    }

    private boolean swipe(int x1, int y1, int x2, int y2) {
        Path p = new Path();
        p.moveTo(x1, y1);
        p.lineTo(x2, y2);
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p, 0, 350));
        return dispatchGesture(b.build(), null, null);
    }

    // ---------- actions ----------
    static String tap(String text) {
        LexiA11y s = inst;
        if (s == null) {
            return "NOSERVICE";
        }
        String q = text == null ? "" : text.toLowerCase(Locale.ROOT).trim();
        if (q.length() == 0) {
            return "notfound";
        }
        if (DENY.matcher(q).find()) {
            return "blocked";
        }
        AccessibilityNodeInfo r = s.getRootInActiveWindow();
        if (r == null) {
            return "EMPTY";
        }
        List<AccessibilityNodeInfo> hits = new ArrayList<AccessibilityNodeInfo>();
        collect(r, q, hits, 0);
        if (hits.isEmpty()) {
            return "notfound";
        }
        AccessibilityNodeInfo pick = hits.get(0);
        for (AccessibilityNodeInfo h : hits) {
            String t = h.getText() == null ? "" : h.getText().toString().toLowerCase(Locale.ROOT).trim();
            String d = h.getContentDescription() == null ? "" : h.getContentDescription().toString().toLowerCase(Locale.ROOT).trim();
            if (t.equals(q) || d.equals(q)) {
                pick = h;
                break;
            }
        }
        if (DENY.matcher(labelOf(pick)).find()) {
            return "blocked";
        }
        AccessibilityNodeInfo c = pick;
        int guard = 0;
        while (c != null && !c.isClickable() && guard++ < 8) {
            c = c.getParent();
        }
        if (c != null && c.isClickable()) {
            if (c.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
                return "ok";
            }
        }
        Rect b = new Rect();
        pick.getBoundsInScreen(b);
        if (b.width() > 0 && b.height() > 0 && s.gestureTap(b.centerX(), b.centerY())) {
            return "ok";
        }
        return "error";
    }

    static String type(String text) {
        LexiA11y s = inst;
        if (s == null) {
            return "NOSERVICE";
        }
        AccessibilityNodeInfo r = s.getRootInActiveWindow();
        if (r == null) {
            return "EMPTY";
        }
        AccessibilityNodeInfo f = r.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        if (f == null || !f.isEditable()) {
            f = findEditable(r, 0);
        }
        if (f == null) {
            return "noinput";
        }
        if (f.isPassword()) {
            return "blocked";
        }
        f.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
        Bundle a = new Bundle();
        a.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text == null ? "" : text);
        return f.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, a) ? "ok" : "error";
    }

    static String scroll(String dir) {
        LexiA11y s = inst;
        if (s == null) {
            return "NOSERVICE";
        }
        boolean down = !"up".equalsIgnoreCase(dir);
        AccessibilityNodeInfo r = s.getRootInActiveWindow();
        if (r != null) {
            AccessibilityNodeInfo sc = findScrollable(r, 0);
            if (sc != null && sc.performAction(down ? AccessibilityNodeInfo.ACTION_SCROLL_FORWARD : AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD)) {
                return "ok";
            }
        }
        int w = s.getResources().getDisplayMetrics().widthPixels;
        int h = s.getResources().getDisplayMetrics().heightPixels;
        boolean ok = down ? s.swipe(w / 2, (int) (h * 0.75), w / 2, (int) (h * 0.30)) : s.swipe(w / 2, (int) (h * 0.30), w / 2, (int) (h * 0.75));
        return ok ? "ok" : "error";
    }

    static String key(String name) {
        LexiA11y s = inst;
        if (s == null) {
            return "NOSERVICE";
        }
        String k = name == null ? "" : name.toLowerCase(Locale.ROOT).trim();
        boolean ok;
        if ("back".equals(k)) {
            ok = s.performGlobalAction(GLOBAL_ACTION_BACK);
        } else if ("home".equals(k)) {
            ok = s.performGlobalAction(GLOBAL_ACTION_HOME);
        } else if ("recents".equals(k)) {
            ok = s.performGlobalAction(GLOBAL_ACTION_RECENTS);
        } else if ("notifications".equals(k)) {
            ok = s.performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS);
        } else if ("quick".equals(k)) {
            ok = s.performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS);
        } else if ("lock".equals(k)) {
            ok = s.performGlobalAction(GLOBAL_ACTION_LOCK_SCREEN);
        } else if ("screenshot".equals(k)) {
            ok = s.performGlobalAction(GLOBAL_ACTION_TAKE_SCREENSHOT);
        } else if ("enter".equals(k)) {
            AccessibilityNodeInfo r = s.getRootInActiveWindow();
            AccessibilityNodeInfo f = r == null ? null : r.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
            ok = false;
            if (f != null && Build.VERSION.SDK_INT >= 30) {
                ok = f.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.getId());
            }
            if (!ok) {
                String[] tries = {"send", "search", "go", "done", "enter", "next"};
                for (String t : tries) {
                    if ("ok".equals(tap(t))) {
                        ok = true;
                        break;
                    }
                }
            }
        } else {
            return "notfound";
        }
        return ok ? "ok" : "error";
    }
}
''')

w('app/src/main/java/pk/lexi/app/MainActivity.java', r'''package pk.lexi.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.AlarmClock;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.telephony.SmsManager;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int RC_FILE = 11;
    private static final int RC_PERM = 12;
    private static final int RC_PERM_WEB = 13;

    private WebView web;
    private WebViewAssetLoader loader;
    private SpeechRecognizer recognizer;
    private ValueCallback<Uri[]> fileCallback;
    private PermissionRequest webPermission;
    private TextToSpeech tts;
    private boolean ttsReady = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(0xFF0B0518);
        getWindow().setNavigationBarColor(0xFF0B0518);

        web = new WebView(this);
        web.setBackgroundColor(0xFF0B0518);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.addJavascriptInterface(new Bridge(), "LexiAndroid");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) {
                    return false;
                }
                openExternal(u);
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                            request.grant(request.getResources());
                        } else {
                            webPermission = request;
                            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, RC_PERM_WEB);
                        }
                    }
                });
            }

            @Override
            public boolean onJsAlert(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setPositiveButton("OK", new DialogInterface.OnClickListener() {
                            @Override public void onClick(DialogInterface d, int w) { result.confirm(); }
                        })
                        .setOnCancelListener(new DialogInterface.OnCancelListener() {
                            @Override public void onCancel(DialogInterface d) { result.cancel(); }
                        })
                        .show();
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setPositiveButton("Haan", new DialogInterface.OnClickListener() {
                            @Override public void onClick(DialogInterface d, int w) { result.confirm(); }
                        })
                        .setNegativeButton("Nahi", new DialogInterface.OnClickListener() {
                            @Override public void onClick(DialogInterface d, int w) { result.cancel(); }
                        })
                        .setOnCancelListener(new DialogInterface.OnCancelListener() {
                            @Override public void onCancel(DialogInterface d) { result.cancel(); }
                        })
                        .show();
                return true;
            }

            @Override
            public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, final JsPromptResult result) {
                final EditText input = new EditText(MainActivity.this);
                input.setText(defaultValue == null ? "" : defaultValue);
                input.setSingleLine(false);
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setView(input)
                        .setPositiveButton("OK", new DialogInterface.OnClickListener() {
                            @Override public void onClick(DialogInterface d, int w) { result.confirm(input.getText().toString()); }
                        })
                        .setNegativeButton("Cancel", new DialogInterface.OnClickListener() {
                            @Override public void onClick(DialogInterface d, int w) { result.cancel(); }
                        })
                        .setOnCancelListener(new DialogInterface.OnCancelListener() {
                            @Override public void onCancel(DialogInterface d) { result.cancel(); }
                        })
                        .show();
                return true;
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) {
                    fileCallback.onReceiveValue(null);
                }
                fileCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), RC_FILE);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        web.setDownloadListener(new android.webkit.DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimeType, long contentLength) {
                if (url.startsWith("http")) {
                    openExternal(Uri.parse(url));
                }
            }
        });

        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                ttsReady = (status == TextToSpeech.SUCCESS);
                if (ttsReady) {
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override public void onStart(String utteranceId) { js("window.__lexiTTS&&window.__lexiTTS('start')"); }
                        @Override public void onDone(String utteranceId) { js("window.__lexiTTS&&window.__lexiTTS('end')"); }
                        @Override public void onError(String utteranceId) { js("window.__lexiTTS&&window.__lexiTTS('end')"); }
                    });
                }
            }
        });

        web.loadUrl("https://appassets.androidplatform.net/assets/admin-index.html");
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == RC_FILE && fileCallback != null) {
            Uri[] result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == RC_PERM) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            js("window.__perm&&window.__perm(" + granted + ")");
        }
        if (requestCode == RC_PERM_WEB && webPermission != null) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                webPermission.grant(webPermission.getResources());
            } else {
                webPermission.deny();
            }
            webPermission = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) {
            web.goBack();
        } else {
            moveTaskToBack(true);
        }
    }

    @Override
    protected void onDestroy() {
        if (recognizer != null) {
            recognizer.destroy();
            recognizer = null;
        }
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        web.destroy();
        super.onDestroy();
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception e) {
            toast("Ye link khul nahi saka");
        }
    }

    private void toast(final String msg) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void js(final String code) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                web.evaluateJavascript(code, null);
            }
        });
    }

    private void stt(String kind, String text) {
        js("window.__lexiSTT&&window.__lexiSTT('" + kind + "'," + JSONObject.quote(text == null ? "" : text) + ")");
    }

    private boolean has(String permission) {
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    private void ask(final String permission) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                requestPermissions(new String[]{permission}, RC_PERM);
            }
        });
    }

    private void launch(final Intent intent) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    startActivity(intent);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Ye kaam is phone par nahi ho saka", Toast.LENGTH_SHORT).show();
                }
            }
        });
    }

    /** Returns a dialable number, "need_contacts" or null when not found. */
    private String resolveNumber(String to) {
        if (to == null) {
            return null;
        }
        String t = to.trim();
        if (t.matches("^\\+?[0-9][0-9\\s\\-()]{4,}$")) {
            return t.replaceAll("[\\s\\-()]", "");
        }
        if (!has(Manifest.permission.READ_CONTACTS)) {
            ask(Manifest.permission.READ_CONTACTS);
            return "need_contacts";
        }
        Cursor c = null;
        try {
            c = getContentResolver().query(
                    ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    new String[]{ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME},
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " LIKE ?",
                    new String[]{"%" + t + "%"},
                    ContactsContract.CommonDataKinds.Phone.TIMES_CONTACTED + " DESC");
            if (c != null && c.moveToFirst()) {
                return c.getString(0).replaceAll("[\\s\\-()]", "");
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (c != null) {
                c.close();
            }
        }
        return null;
    }

    private void startListening(String lang) {
        if (!has(Manifest.permission.RECORD_AUDIO)) {
            ask(Manifest.permission.RECORD_AUDIO);
            stt("error", "not-allowed");
            stt("end", "");
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            stt("error", "service-not-allowed");
            stt("end", "");
            return;
        }
        if (recognizer != null) {
            recognizer.destroy();
        }
        recognizer = SpeechRecognizer.createSpeechRecognizer(this);
        recognizer.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle params) { stt("start", ""); }
            @Override public void onBeginningOfSpeech() { }
            @Override public void onRmsChanged(float rmsdB) { }
            @Override public void onBufferReceived(byte[] buffer) { }
            @Override public void onEndOfSpeech() { }
            @Override public void onEvent(int eventType, Bundle params) { }

            @Override
            public void onError(int error) {
                String e = "aborted";
                if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                    e = "no-speech";
                } else if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                    e = "network";
                } else if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                    e = "not-allowed";
                }
                stt("error", e);
                stt("end", "");
            }

            @Override
            public void onResults(Bundle results) {
                ArrayList<String> list = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (list != null && !list.isEmpty()) {
                    stt("final", list.get(0));
                }
                stt("end", "");
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                ArrayList<String> list = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (list != null && !list.isEmpty()) {
                    stt("partial", list.get(0));
                }
            }
        });
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang == null || lang.length() == 0 ? "ur-PK" : lang);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        recognizer.startListening(i);
    }

    public class Bridge {
        @JavascriptInterface
        public String isApp() {
            return "1";
        }

        @JavascriptInterface
        public void listen(final String lang) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    startListening(lang);
                }
            });
        }

        @JavascriptInterface
        public void ttsSpeak(final String text, final String lang, final double rate, final double pitch) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (!ttsReady) {
                        js("window.__lexiTTS&&window.__lexiTTS('end')");
                        return;
                    }
                    String tag = (lang == null || lang.length() == 0) ? "en-IN" : lang;
                    int r = tts.setLanguage(Locale.forLanguageTag(tag));
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                        tts.setLanguage(Locale.forLanguageTag("hi-IN"));
                    }
                    tts.setSpeechRate((float) rate);
                    tts.setPitch((float) pitch);
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), "lexi");
                }
            });
        }

        @JavascriptInterface
        public void ttsStop() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (tts != null) {
                        tts.stop();
                    }
                }
            });
        }

        @JavascriptInterface
        public void stopListen() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (recognizer != null) {
                        recognizer.stopListening();
                    }
                }
            });
        }

        @JavascriptInterface
        public String call(String to) {
            final String n = resolveNumber(to);
            if (n == null) {
                return "notfound";
            }
            if ("need_contacts".equals(n)) {
                return n;
            }
            if (has(Manifest.permission.CALL_PHONE)) {
                launch(new Intent(Intent.ACTION_CALL, Uri.parse("tel:" + Uri.encode(n))));
            } else {
                ask(Manifest.permission.CALL_PHONE);
                launch(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(n))));
            }
            return "ok";
        }

        @JavascriptInterface
        public String sms(String to, final String text) {
            final String n = resolveNumber(to);
            if (n == null) {
                return "notfound";
            }
            if ("need_contacts".equals(n)) {
                return n;
            }
            if (has(Manifest.permission.SEND_SMS)) {
                try {
                    SmsManager m = Build.VERSION.SDK_INT >= 31 ? getSystemService(SmsManager.class) : SmsManager.getDefault();
                    ArrayList<String> parts = m.divideMessage(text);
                    m.sendMultipartTextMessage(n, null, parts, null, null);
                    toast("SMS bhej diya");
                    return "ok";
                } catch (Exception e) {
                    // fall through to composer
                }
            } else {
                ask(Manifest.permission.SEND_SMS);
            }
            Intent i = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(n)));
            i.putExtra("sms_body", text);
            launch(i);
            return "ok";
        }

        @JavascriptInterface
        public String whatsapp(String to, String text) {
            String n = resolveNumber(to);
            if ("need_contacts".equals(n)) {
                return n;
            }
            String url;
            if (n == null) {
                url = "https://wa.me/?text=" + Uri.encode(text);
            } else {
                String d = n.replaceAll("[^0-9]", "");
                if (d.startsWith("00")) {
                    d = d.substring(2);
                } else if (d.startsWith("0")) {
                    d = "92" + d.substring(1);
                }
                url = "https://wa.me/" + d + "?text=" + Uri.encode(text);
            }
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.setPackage("com.whatsapp");
            try {
                startActivity(i);
            } catch (Exception e) {
                launch(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            }
            return "ok";
        }

        @JavascriptInterface
        public String openApp(String name) {
            PackageManager pm = getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN);
            main.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> list = pm.queryIntentActivities(main, 0);
            String q = name == null ? "" : name.toLowerCase(Locale.ROOT).trim();
            if (q.length() == 0) {
                return "notfound";
            }
            for (ResolveInfo r : list) {
                String label = String.valueOf(r.loadLabel(pm)).toLowerCase(Locale.ROOT);
                if (label.contains(q) || q.contains(label)) {
                    Intent i = pm.getLaunchIntentForPackage(r.activityInfo.packageName);
                    if (i != null) {
                        launch(i);
                        return "ok";
                    }
                }
            }
            return "notfound";
        }

        @JavascriptInterface
        public String alarm(int hour, int minute, String label) {
            Intent i = new Intent(AlarmClock.ACTION_SET_ALARM);
            i.putExtra(AlarmClock.EXTRA_HOUR, hour);
            i.putExtra(AlarmClock.EXTRA_MINUTES, minute);
            i.putExtra(AlarmClock.EXTRA_MESSAGE, label);
            i.putExtra(AlarmClock.EXTRA_SKIP_UI, true);
            launch(i);
            return "ok";
        }

        @JavascriptInterface
        public String timer(int seconds, String label) {
            Intent i = new Intent(AlarmClock.ACTION_SET_TIMER);
            i.putExtra(AlarmClock.EXTRA_LENGTH, seconds);
            i.putExtra(AlarmClock.EXTRA_MESSAGE, label);
            i.putExtra(AlarmClock.EXTRA_SKIP_UI, true);
            launch(i);
            return "ok";
        }

        @JavascriptInterface
        public String map(String query) {
            launch(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(query))));
            return "ok";
        }

        @JavascriptInterface
        public String openUrl(String url) {
            if (url == null || !url.matches("^https?://.*")) {
                return "notfound";
            }
            launch(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            return "ok";
        }

        private boolean torchOn = false;

        @JavascriptInterface
        public String torch(String mode) {
            try {
                android.hardware.camera2.CameraManager cm = (android.hardware.camera2.CameraManager) getSystemService(android.content.Context.CAMERA_SERVICE);
                for (String id : cm.getCameraIdList()) {
                    Boolean f = cm.getCameraCharacteristics(id).get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE);
                    if (f != null && f.booleanValue()) {
                        boolean v = "toggle".equals(mode) ? !torchOn : ("on".equals(mode) || "true".equals(mode));
                        cm.setTorchMode(id, v);
                        torchOn = v;
                        return "ok";
                    }
                }
                return "notfound";
            } catch (Exception e) {
                return "error";
            }
        }

        @JavascriptInterface
        public String volume(String action, int level) {
            try {
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(android.content.Context.AUDIO_SERVICE);
                int st = android.media.AudioManager.STREAM_MUSIC;
                int max = am.getStreamMaxVolume(st);
                int cur = am.getStreamVolume(st);
                int step = Math.max(1, Math.round(max / 6f));
                int v = cur;
                if ("up".equals(action)) {
                    v = Math.min(max, cur + step);
                } else if ("down".equals(action)) {
                    v = Math.max(0, cur - step);
                } else if ("max".equals(action)) {
                    v = max;
                } else if ("mute".equals(action)) {
                    v = 0;
                } else if ("set".equals(action)) {
                    v = Math.max(0, Math.min(max, Math.round(max * level / 100f)));
                } else {
                    return "notfound";
                }
                am.setStreamVolume(st, v, android.media.AudioManager.FLAG_SHOW_UI);
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        @JavascriptInterface
        public String ringer(String mode) {
            try {
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(android.content.Context.AUDIO_SERVICE);
                int m = "silent".equals(mode) ? android.media.AudioManager.RINGER_MODE_SILENT : ("vibrate".equals(mode) ? android.media.AudioManager.RINGER_MODE_VIBRATE : android.media.AudioManager.RINGER_MODE_NORMAL);
                try {
                    am.setRingerMode(m);
                    return "ok";
                } catch (SecurityException se) {
                    if (m == android.media.AudioManager.RINGER_MODE_SILENT) {
                        try {
                            am.setRingerMode(android.media.AudioManager.RINGER_MODE_VIBRATE);
                            return "ok";
                        } catch (SecurityException se2) {
                            // needs Do Not Disturb access
                        }
                    }
                    launch(new Intent(android.provider.Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS));
                    return "need_dnd";
                }
            } catch (Exception e) {
                return "error";
            }
        }

        @JavascriptInterface
        public String brightness(int pct) {
            try {
                if (!android.provider.Settings.System.canWrite(MainActivity.this)) {
                    launch(new Intent(android.provider.Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:" + getPackageName())));
                    return "need_write";
                }
                android.content.ContentResolver cr = getContentResolver();
                android.provider.Settings.System.putInt(cr, android.provider.Settings.System.SCREEN_BRIGHTNESS_MODE, android.provider.Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL);
                android.provider.Settings.System.putInt(cr, android.provider.Settings.System.SCREEN_BRIGHTNESS, Math.max(1, Math.min(255, Math.round(pct * 2.55f))));
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        @JavascriptInterface
        public String battery() {
            try {
                Intent b = registerReceiver(null, new android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                int lv = b.getIntExtra(android.os.BatteryManager.EXTRA_LEVEL, -1);
                int sc = b.getIntExtra(android.os.BatteryManager.EXTRA_SCALE, 100);
                int stt = b.getIntExtra(android.os.BatteryManager.EXTRA_STATUS, -1);
                boolean ch = stt == android.os.BatteryManager.BATTERY_STATUS_CHARGING || stt == android.os.BatteryManager.BATTERY_STATUS_FULL;
                int pct = Math.round(lv * 100f / sc);
                return "Battery " + pct + "% hai" + (ch ? " aur charge ho rahi hai." : ".");
            } catch (Exception e) {
                return "error";
            }
        }

        @JavascriptInterface
        public String settingsPage(String which) {
            String a;
            if ("wifi".equals(which)) {
                a = android.provider.Settings.Panel.ACTION_WIFI;
            } else if ("internet".equals(which)) {
                a = android.provider.Settings.Panel.ACTION_INTERNET_CONNECTIVITY;
            } else if ("bluetooth".equals(which)) {
                a = android.provider.Settings.ACTION_BLUETOOTH_SETTINGS;
            } else if ("location".equals(which)) {
                a = android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS;
            } else if ("display".equals(which)) {
                a = android.provider.Settings.ACTION_DISPLAY_SETTINGS;
            } else if ("sound".equals(which)) {
                a = android.provider.Settings.ACTION_SOUND_SETTINGS;
            } else if ("airplane".equals(which)) {
                a = android.provider.Settings.ACTION_AIRPLANE_MODE_SETTINGS;
            } else if ("battery".equals(which)) {
                a = "android.intent.action.POWER_USAGE_SUMMARY";
            } else if ("dnd".equals(which)) {
                a = android.provider.Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS;
            } else if ("accessibility".equals(which)) {
                a = android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS;
            } else {
                a = android.provider.Settings.ACTION_SETTINGS;
            }
            launch(new Intent(a));
            return "ok";
        }

        @JavascriptInterface
        public String music(String action, String query, String app) {
            try {
                if ("search".equals(action)) {
                    String q = query == null ? "" : query;
                    if ("spotify".equals(app)) {
                        launch(new Intent(Intent.ACTION_VIEW, Uri.parse("spotify:search:" + Uri.encode(q))));
                    } else {
                        launch(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=" + Uri.encode(q))));
                    }
                    return "ok";
                }
                int code;
                if ("play".equals(action)) {
                    code = android.view.KeyEvent.KEYCODE_MEDIA_PLAY;
                } else if ("pause".equals(action)) {
                    code = android.view.KeyEvent.KEYCODE_MEDIA_PAUSE;
                } else if ("next".equals(action)) {
                    code = android.view.KeyEvent.KEYCODE_MEDIA_NEXT;
                } else if ("prev".equals(action)) {
                    code = android.view.KeyEvent.KEYCODE_MEDIA_PREVIOUS;
                } else if ("stop".equals(action)) {
                    code = android.view.KeyEvent.KEYCODE_MEDIA_STOP;
                } else {
                    code = android.view.KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
                }
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(android.content.Context.AUDIO_SERVICE);
                am.dispatchMediaKeyEvent(new android.view.KeyEvent(android.view.KeyEvent.ACTION_DOWN, code));
                am.dispatchMediaKeyEvent(new android.view.KeyEvent(android.view.KeyEvent.ACTION_UP, code));
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        @JavascriptInterface
        public String appSettings() {
            launch(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            return "ok";
        }

        @JavascriptInterface
        public String locate() {
            try {
                if (!has(Manifest.permission.ACCESS_FINE_LOCATION) && !has(Manifest.permission.ACCESS_COARSE_LOCATION)) {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, RC_PERM);
                        }
                    });
                    return "need_perm";
                }
                final android.location.LocationManager lm = (android.location.LocationManager) getSystemService(android.content.Context.LOCATION_SERVICE);
                boolean gps = lm.isProviderEnabled(android.location.LocationManager.GPS_PROVIDER);
                boolean net = lm.isProviderEnabled(android.location.LocationManager.NETWORK_PROVIDER);
                if (!gps && !net) {
                    launch(new Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS));
                    return "off";
                }
                android.location.Location best = bestKnown(lm);
                if (best != null && System.currentTimeMillis() - best.getTime() < 120000L) {
                    return "ok:" + best.getLatitude() + "," + best.getLongitude() + "," + Math.round(best.getAccuracy());
                }
                final String prov = gps ? android.location.LocationManager.GPS_PROVIDER : android.location.LocationManager.NETWORK_PROVIDER;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            lm.requestSingleUpdate(prov, new android.location.LocationListener() {
                                @Override
                                public void onLocationChanged(android.location.Location l) {
                                    js("window.__loc&&window.__loc(" + l.getLatitude() + "," + l.getLongitude() + "," + Math.round(l.getAccuracy()) + ")");
                                }

                                @Override
                                public void onStatusChanged(String p, int st, Bundle ex) {
                                }

                                @Override
                                public void onProviderEnabled(String p) {
                                }

                                @Override
                                public void onProviderDisabled(String p) {
                                }
                            }, android.os.Looper.getMainLooper());
                        } catch (Exception e) {
                            // ignore, JS falls back to lastLoc()
                        }
                    }
                });
                return "wait";
            } catch (Exception e) {
                return "error";
            }
        }

        private android.location.Location bestKnown(android.location.LocationManager lm) {
            android.location.Location best = null;
            try {
                for (String p : lm.getProviders(true)) {
                    android.location.Location l = lm.getLastKnownLocation(p);
                    if (l != null && (best == null || l.getTime() > best.getTime())) {
                        best = l;
                    }
                }
            } catch (SecurityException e) {
                return null;
            }
            return best;
        }

        @JavascriptInterface
        public String lastLoc() {
            try {
                android.location.LocationManager lm = (android.location.LocationManager) getSystemService(android.content.Context.LOCATION_SERVICE);
                android.location.Location b = bestKnown(lm);
                if (b == null) {
                    return "none";
                }
                return "ok:" + b.getLatitude() + "," + b.getLongitude() + "," + Math.round(b.getAccuracy());
            } catch (Exception e) {
                return "none";
            }
        }

        @JavascriptInterface
        public String mapAt(String lat, String lon, String query) {
            try {
                String la = lat.replaceAll("[^0-9.\\-]", "");
                String lo = lon.replaceAll("[^0-9.\\-]", "");
                String q = (query == null || query.trim().length() == 0) ? (la + "," + lo + "(Meri location)") : query.trim();
                launch(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:" + la + "," + lo + "?q=" + Uri.encode(q))));
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        @JavascriptInterface
        public String navigate(String dest) {
            try {
                String d = dest == null ? "" : dest.trim();
                if (d.length() == 0) {
                    return "notfound";
                }
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=" + Uri.encode(d)));
                try {
                    launch(i);
                } catch (Exception e) {
                    launch(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(d))));
                }
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        @JavascriptInterface
        public String prefGet(String k) {
            try {
                return getSharedPreferences("lexi_secure", MODE_PRIVATE).getString(k, "");
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void prefPut(String k, String v) {
            try {
                getSharedPreferences("lexi_secure", MODE_PRIVATE).edit().putString(k, v).apply();
            } catch (Exception e) {
                // ignore
            }
        }

        @JavascriptInterface
        public String uiEnabled() {
            return LexiA11y.inst != null ? "1" : "0";
        }

        @JavascriptInterface
        public String uiScreen() {
            return LexiA11y.dump();
        }

        @JavascriptInterface
        public String uiTap(String text) {
            return LexiA11y.tap(text);
        }

        @JavascriptInterface
        public String uiType(String text) {
            return LexiA11y.type(text);
        }

        @JavascriptInterface
        public String uiScroll(String dir) {
            return LexiA11y.scroll(dir);
        }

        @JavascriptInterface
        public String uiKey(String name) {
            return LexiA11y.key(name);
        }

        @JavascriptInterface
        public String saveFile(String base64, String mime, String name) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) {
                    return "error";
                }
                OutputStream out = getContentResolver().openOutputStream(uri);
                out.write(bytes);
                out.close();
                toast("Downloads mein save ho gaya: " + name);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, mime);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try {
                    startActivity(i);
                } catch (Exception e) {
                    // no viewer installed; file is still saved
                }
                return "ok";
            } catch (Exception e) {
                toast("File save nahi ho saki");
                return "error";
            }
        }
    }
}
''')

# ---- assets: web app files from repo root ----
found = []
for f in ASSET_FILES:
    if os.path.exists(f):
        os.makedirs(os.path.join(OUT, 'app/src/main/assets'), exist_ok=True)
        shutil.copy(f, os.path.join(OUT, 'app/src/main/assets', f))
        found.append(f)
if 'admin-index.html' not in found:
    raise SystemExit('admin-index.html repo ke root mein nahi mili. Isay isi folder mein upload karein.')

# ---- icon ----
import base64
ICONS = {'mdpi': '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', 'hdpi': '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', 'xhdpi': 'iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AABAc0lEQVR42n2dd5xkV3Hvv3XODR1mZmd2dmdzkLSrLCEJRSShAMhEEwTYCBvb8ACBn58INunZoPc+gLGxwcBzxBaGZ2yLjEEkIRBCWUJCcXe1Wmlznjwd772n3h/33u57e0ZP+tztnu6ZDnXq1Kn6VdWvBFBBEAEUFBDI/pXeT/1bk/1kkOx+/y8EMNmtQu/f/G9B0eyx4n9a+u3Fj+qiV6Twjoiimr6LCoimtyCgIJL9lWrvrxRBRLKHss8nJnuOwvfSRZ81vRyoS28B6X0zzV4huyR/X130vXK5a/8T5u8r+bLkX7Ek+HxhpCdsk79c4TZ/Myl9Ge0tsQwsiRY+XPFfBkSvi8TBgNj0OcUnS9w36ffNHxNTWJD+opEtdPpzLnyAJP2W+WJI9l1Ue99NCt+v96Gy1/bKH4qS8CjtBJOJ1hSEb3s7wWT3Ke0CWfTFeztC+t9NM43Swv4o75R8QVxpWaSgj4t3iC7+HvJcQpe+8MUOLJ0OXC774AloduFQkmwxHKL935XCHpbcxPRuwSPbmvm2TH+WJTRaesIWLAYvu7UYfIx4GDysWETyxbG991Kk97plMeWbt78AWlqK/gZ3JIW9IYuWJ/3KrrTJNTMDSl/IWhJ43/yUL0HEgTgEl76SOlRj1CWgceGKsssACUqS7QgDkt6mP/fVP/8GIumeKWh+UeimJHiTCdUSYPExBHgS4pkAIz4SByghUMFQwSfMFsob2A19kfXMj8nF51BJ0Myua2YSnSY4kv4yqSKSfkaHQ5FMD5NsMQtGzRicaE/bVQQ1FiTTP7GoeIBBjde7j4sgiSCOwXXBtMDvYLwuaBcXd8B1wLXT5122EKQLJJqbJNczXVoyzJrugEHhDy5CLvye0KngUyW0dXyGkGQZNSZY7W/k5NM3cdqZG9i8YZyxkTo1DTDOkjSUpAlxG6I2xF2II+h2HFEErbajnTiakRIDUQJRDDGQaLq5Y6d0nSNKYhJRYnF0SEhUSYwSaUwkQGBIrEG99Db2hCQ0uNDgahaqFlM3SM2gFaBuMHWDXwUvNHgVCGqGqo2pRB3aM03m9s1w4Imj7NxxiLm9+6F9AIIjWGZJogbETZA2OAPa7SmZ4LKdr5m654qQegpiEC1qp5Rsft/cWPxM8DVCM0TFLKMab2A95/KCC8/jiutO4syLVzLu+SS7YWYHTO2B2eOwMA+tBWg3od1KaDZj2lFMnICLLS62dGPoJAltlxC5iPT/Lm2atGjT0iYNpmkwS1daxHSJtJsaJbE4URIBjAfGklgLNgQvBK8CXoAGPhqGuKCCVkK04kMlROoBZsjH1H2k5uMNG4JlltoKj+FVsHIDrJqA9XWozsHkIzPceet+fnn74yT7foXoDugeRbvzkDRB24jrFkxUkpmi1Iz1jadDDEZ7/lt2QOWHaW7fLT4+VXzq1OwotWQdG7iYV77gGl75p6dy4uU+PAOT33ccvttxbK8yMwOzDWi0lfl2TNO1aRNn1pRMvA3mmWSegyxwiAUO0+AoLaboyBwRTWK6JNollgincWo7M6dN1AJ2wMaXbbqKAWPBmPRsMhaMnx62xgPxEeujJkRsBfwq4lXAryHVZXij4wSrVlPbvI7xM1dxwvPGOPNUy+kezO2Cb/3nAX7wtdvh0M8wbheuPQXxPCStbBGidBFEC25r4QQsL0Buemz2r48lxKdCwDA1b4zh+GQuX3Yt13/qRZx9fQWmldmvJkz+HGYPCQsdaLZgvqHMNhIaTUcUGVouZpZjHGcXh3iCozzJlD7LHAdpMUNMB9QV3Mq+lwWCiCkd4n1L2o9Fer4/AkYKh2l22Bqb3bfpc8Yg+UL0FiNEbAg2XRDxaog3jAlHsSMrqG3cxMS5mzn1ylU8/9yQs4zwxK8SPvPXj7Dvjm9ju/eTNA9DNAuumZ4NGiGZt9TzpJ57AUym+R6WILX1DFP3ljMUn8pvnf023nPzJQydqjR+nDD/I2F+FzTmUsE3GspCw9FpWVzbMtNK2Bk/xGP6U57lbqZ0F23mQBSDyTwHKbiexeN50P8vOtFSWITCJekllD0aTKpSaky6y7Odkd76iPHABIgJskUIwKsgfh0JhjFBHQmHSfwRNBilsnI1Gy/azIUvW8k1p1qqEXzyE/v55b/+G7b5c5LGQYhmwLUQ7YKLe25q0a21IDeKUAquLB4GP9P8OnVvOfV4K79/+bv44HcuwszG7Pu4cvg7wtQumJuG5gI0WglxJNScTzuOua/1U/6r+5fcrv/AHr2HtkxnOyvE4qceCYqSZC5m3LvvSFBxmUeT+jfF2zxuSL9QUtCs/jZXKT+W/n7S+/IiRZ8+/xtXCJzyRXaoaqqcfkhQCUGUYwcW2PHrFvtnEuzmkOteNkbLnsoT9x7FymE0SQUvmn7m4uvmR7RX9vtzV9PDI8SjQsUOEcTreOMFb+GPb7qAmdtitn9BmDkidLuKc6BGcSZhKAgJPfjlwo/4zsyX2R0/iojD05AKwyQa4YhwkmQ+dSpc13Mucx8+E5aWA3dKcQGLIup+xC7pazlBpRgUusykZe/hTLoIzvYiWMHhVItREWI8xCa47hzaPkLn4CSuO4VGCzSw/PSbw9z7xau54sbf4bo/WkGn8ft8/6+mseHdJC5CNSoEbD0gJHdDpQeipAvgYTPzE5ga1i3nsg2v5MN/fjVHvhlz72eEmXmlm8RokrpTviesqIY8HW3j5vnP8Uj7LixQkZBEYxI6mYanGuw0DXBUNRN+McByA6aIJSJzlsCpCguhhcNYMxOkpo/XaOYSGluAClIZqMvccuOlLmPSImlM0pk8imsfwXUXSJ1jH2wFvCqmMsrCY9/nlrfNsPdj7+R/fGgD+559C4/cfAwTNHGunR3GUsLJAKzB3JgfvCYzPR4hvtQIZRnruJgvfPBdeId9vvcxx6G5BtNuloWkRVvbqHpUtcJP4n/hH+c/woH4KSoSAkpCF0ecCT81K1AIuJa4WBQHl0Guwfi4GAvLAJ6UxnC5uckULfOieo8VsKsUHLPpwrgWcWs/3bntxAs7cZ3jaBIh4qUHtOkHl5okiImxOsvh22bZs/xk3vXHJ/HLW7p0jm1DtJEGaSUzlHr/VsTeSKb7/YO3QsUM47n1fPDSd3PFeZv5t4832LMwxZQ9xIIu0KGFwQcSbubD/CT+J1IwwiPKNL6v9VoSsCPbAZnmLyl80RKWKiWr3MdopAdMFDBGofDcgPEq4Gz55u+hu2LQpEHcOUDc3IuLphB1CAEiPkYyQFJTfz7dbRkw5xLURXhmmkO3RYxcfjpXXL2Fe772BMYcSM8DjdPArKAwVrA35kdvCjGEBFLH6BDnV36DT/6313PLt+a5Z+dB5u1+FpIFOjSx4hNJg6/zPrbxM+oyQkJEkh2kZXueFA7apTS/bH4GgbDiKaADwl8KNtTCwrAIl80h7KIttqhr46IjJN2jqGsDFhGvh/gaDJJ7V1rcNfQOcFyCaoyJp9h2V41XfPhc9u5UJh9/FGMWUNfNMKH+jrYi3o0m87lzvz80NTxdy0cvfRfLlo1z09d30rIHmEum6UoTi0ckTb7PRzioj1FlhIg2Kq4nZFfwRp7bzieLXM/cR9bMfPRQRCla+pIoWQzxLQZWighzX++99GBMpnHxJKrdTPC2J/ZcOSXb32lsUs4X9IBVFBKH+DHJwYipyilc9Ttnc/9/PgK6F1wX0TgzRen3NH0orr8IqgGnmLO5+twz+MYPn+U4+5nVY7RZICaiK01u5RMc1e0E1IiklQpTE1SSks13xD33srcLRAtuZe4iFl1FLdn3fNunqIn20cnnwE7T3xmAtfvYd/b6Aq5JEh3GJXMZMml7iak+MJOdi1JlzF+PJcQQZLFSthOU1FS5GFwHbc8hlR08/I8/QesV1l92EdoZQoyfRuaZWqSObQHzEQye8Yg15MoNFzKXOO7e/jRdOUbDzdChgaDcr1/ksD6GT5WYTgGpTHCaZMKNswM4zp7rmyLVuLAjCiZICoeq5DB5ATEt3/S1XGRRbmBpr6l/q24O56YyTcxyAKqFRFTRKgRUZBknrXseAcNYAqS3G3Kc36GagHbRpIXocTj0APd/dxfnvPp8SMYR66fmrmf80pNnIPS3BIxx5RnncPfD+znOYZoyRYcFjHjs0B+zmzsJqJHQzQxMrt3xomCqGGD13NAlhJ8nnCTHBnUQGpce3FDM1PXyDL0IONeuPLuVXWIyQTtws6g2U/g5fx2hkEhKf7fvFVYZsZt43tarCJnAkwoWP/MccwXOkc8EtINGDZC9bL/lEYa3bMCMb8S5DIOS/vcxosVEi4eqxxpZx6ax1dyz/Rm6TNHSOQCmeYYd/ABLSEL0nAfscwlecQOh+FLamvns0hdkjvkogqgpPZYLWTWFNTTLEYhkj2ULIFhEI1TngDhNFuULLOnrUoLf+6bHZxlrKmfz8iuuYVxOJ9ARPGq9nWB6C5cZFk3SA9ebYf6JJ5iZ81i+dStEfoo99fCr3r3sqBGPRA0njW3GtX2entxPwhwxXZzE7NBbiGn1Is2iYHN773qCThZ5ObmBkIEsW1+LDKIZAKemBIn3tdn2rlSo/ccl03LV9Opl5bCpaaCRO389E4AIqjKQevUwEmClRsUuI2Ad52+5iisvW8UZy68ilHWEZgSPKibbCX3gMA8GI4QWzO1ics88YydtBBdmC5C/N3lOONsOGBI81g5NcHyqwzE9Qmya+FrjMI8wxdP4VElTJkVHzy1Z81DM/vdvB80Ki6C27HAqx8Ka23kphGHFPIbJztm+dqmYbKO1Ubpp9DqY3s8SJCq5MvhYCQlMndAME8oE6+Lf4LffcinzTzne/IprePYrhzgqtyE2NX+RAyXKPl8/Wa/aAY4wuWeacNVqoJJC4zlcooUFkCwaBsuoP8qxmRYNpgmI6DDHPr0Xgy1oNQO+tg748EVPon/GGEmv9BCTReUn5ZiWPGVdMlpukXffT5+WPUQF082eq2ZJkcI76uBxblB8nAuIXI2QLZwQvJwPfeJaLrymxi8+FbF2fIQPv/U6/uomyw5uJaabLW6cLWD/ZEvjgzkaR2YJNg8BQYb+5OZU8pRkMRvmEVJjstGiwwIhPsfZTpNjeFSy7P+gtuuiEpL+K+YRdkjgVSD2UK0g+D0910KsQO+gdr1l1h6WqEt4NKag9QWBqksxG/WBoBD+Z2eQEUjzNNn5bTFUqfsrmVi2mdM3X8TLr3wZv/nGE5k4WWntTWh6hju/2uWKN47xuU+8g58/dgF3PHY723ffzXRzDy2dIqFTrn6gSXdmBmUCxC9UXRSrInrCt1g8cJb5KCKhS4zjmD6ZbvFekKQDBqL8sxSEY/AIpE6oI5h4NRvt6Ww+cQMjI8vAGTRROkmXrmuRaEKXTvq+2iXJYNwkiYnihEQd3cQRu4TY5fliSe+rEmcpebWKeop4FrGCeCZbozQdmDil3enS7XRwrRZ0FiBuI4HBC+qI5xOJ5cDsQXYfHmd0zTLmFxRvNVQ2CZPzhv2HDnKsNUXXtVFVVAOsBBnoGqeuRmb+4sYCUXtVmonDlnarV7bBfTPUdm0EYU4P0uAoBq8UqZZNjg4kTfrQti9VfF3GKnsBN7z3el5x7fNYOVohqAFDmVnuAC3QGUhm06s7DZ05aC9AqwmtDrQimGsrCwnMR8oCSgNhQZQFC81AaVeFaFhhVGAEgtH08oegUlOGKlDxFN/FeM2I7uQ8h3ZP8eRDu3nw3ic5tv1xjh3Zz97Dz/DTO37Al/7xUt76+6/nPR87iRMuj1m+2eer37qTr3/lq8ywDR/HuLeGsfoERxvQ1QUqJs1rO0yagWh30MSCCdJKDOmX6CxRmGVwidBOWoAyy97MNHiF6JMeqlneAVJO60iIpcbq2ln8y1/+by48ZQOztzmaNiZeDd46sGvTRXCTkByBzgFoHoSFI8r8JMwtCLMtmO7ATEeZV2iIsIDS8qATCt0KxHVIhgQ3BK4rRE1ws6DzgsyBGYVgTKiMwPAITCzzWb2myomnjvDCS9ex8s1n0Zl/FT+/6wif++Iv2PGz7zJem6LtfskX/vE4G05+H3/wnjV88oYd/NuPv0zg7aCicyQkLEiHLctfwJuueB9P7n+UWx79Pr6ZIs5QARcpSZxC3MUdoCkcHd6Yo6CB1IFhLhy5jDj2eLhxN9PyOAndQmGh9jL6S9ZpFkpYAlMj1I38n+v/grM7W9j5jQ4kBlsRbChpGhZJEyczQnxc6EwJ7TloNYRWR2hG0IzTq43QUegiRAKxSa/EQuJJdguRERKrqC+oD2rTRRYLxhesTeuKjFNcosQuzU2sqMKLtw7z1tedwRQncM+dv8IkR0lkjqOHq1z1kufx0Y98hZn5X9LRKSLXINEWHTfHwbln2X94jhtf914uueB8br1vB2JbOKeYiUuobVjD3CN3IExllRMpPG2Wgq5UhcglNJkiYiHNpQ4UpvYD1SJ03Pd2AlOl40Kuv/QdnN06g8d+2oWKRxRB1IBoHuI5SGYVNwNuAaIFJWoocVuJu2ldUBSndVE56isimCznbgSsEYzJ4lfpZyZFBXWKRkoSKd0udLtCFEGSpJ/SN8JYIKwNDWsDQ02EY7FjVhI++JHzOOfqS5lvzpOYYzy19xf8x1ce58DkfURMEekCCS0cXcARSMye+bt5z+f/jjef83w+/rYbiOJV+FR7cEmKKNoSfOgtVUeZOCVRR5tJHEl2AC9VLKiF4tW+O2sloOPg4vGree3q3+Kx+2LCmqHdysp02oppgM458MFLBG2BidMP5FsIQ6UeZ8tqAKtIlB4ZHoIviu9B24cghE5FiCtCXIN4SEiGBJYJdgz8lRCOQ1B3+LXMGTEw14UdXXjWCB2nHJyHw/NwYMqxfqNlLjmKS2aIXchcYwc/+el/0eg+TUQD1U7PI1SUWCOqNmRv8ig337yHG95zMV+99SIe2vsTasamyiEeg5iut1SaL90BMW1mCglkXXTw5qm9FC2WHnpo8anISt524ns4tMPS7EZ4gSGOlW7XUU8s9YpleDnIivRt2w6iEDo+tA00HTQctAWSEPxKemaHHgwHEHkQBxAFEPkQVyCpg1YVV0lwlYTIa9KMZ1nYF3N8l6W7fANHIsvxtrLgoCOQVKAy4vCrgibQXUior/Dx7vg1O3/4VcTrEscRKjFP7byTbnIc1XYBVumbXlXBE6FxLEKmlQvO3MqDe28Hk6C55yP9YmAte0FaiGuFruvQZQ6bpqlLReOlHaN5hWlqfnwJ6Khy7cQfsKp5Kkdmu9SqAupYPuwzvgG6Y47H5g+x8/YD7NpzmP2HppianqHRatFtRcRJTOxiuhplKR6HGoczWYQgihMlJk7TnpKQEJNoREITJKKTzCEaIcHlRME6Rl94La3hhE7UAU8gNDDkYUcEtxyCZYAkBMt9VrSP88SfvRvtHkFsiHOKEnNk8kmcNgueYAG6IECoMaYb2LJ8Da1jgpgMkslQ3T6cIr2w3xsMmhRIHHRcG0cHL6smWFz2XTBHmueUAxyWzd65vHTkrRyeTPCC1ONYsQn2+M/ypYfv4u6dD/LM0aeY5TAxcyQ0UTooHSDKkt6unO5yix9a6r/8GBipjrJ65bs5EJ/AqvNfyoKMEB86ggkE9QwEPkQhLqmixsdpTH2dz4baHLve83Y6hx5OK+aSTqrd4tLqhhKUklWGExLYOnGyjtdsfSPrR+tMJfDY3j1AgnMxYgbtfwoCeovMD0qSQFfbmSDMIsyy3EfT/zC+hCRa4U2r34+ZG6JWTThha8Au3c4XHvo2d+6+nWndj6GNlQRrUk9Z1eDUR/F6NTg6mKQRlqjZp1BtnCbUE7fAaRuuYtX4H/Lwvoj6Ceczc6hLs7MTDQzqe+B7EAQQx4ixOF+obPY5ZXyOp/7k3Sxs/yFiPTSJ+6ufdw/lQhQPwUeoEtghkngVl69+I2+49EJqofLIzAF+tf1RPJOQuKhvflR6KTrt1QUNRLOJOiIX9Us8FuU3pAdikQnfk5CuKi8ceTWXDl9NEEKyeo6/ffbf+dFT32NODxDgqBnFqY9TgyY59BBnzksRvu7XCaVFrfTakXoAUfYxjHg4VdAFXnrOu/HkOu5+epb6xBk0ZmboJPNIaNPSnNhLDxVVxA/QVkzl7CHOWTfDjg/cwMyj30CsQZM49Vy0t7wF3MlHJMRIldAbJuls4vw1b+Cj77yWyhFH/QyPz3zxazS7u/G8GJUMRej1CJSgiGITTXYGOKHrokK7UqFFZ8BpEhGMpjWWw7qed59+A2vH4BcL9/HPd97E7oXHqYll1KxAnWBcoQFCM9BNMjRIFUdMTIeYJjEtHK2svKWbLpSWF8UzPrGLqPgV/uDKz3L8yNXc+cRuRlZuYLZxkFiaGN/iIskCAgdikYqiHWXo+aNcsOUYj73/j5h88jsYC+pcodHM9BM3YoAAMVWMqRP4o8TN07ni9Ov43x+8Anu0y8bLAj73w9u47ZFbCCttOt0YX1x2+C5uAfAYqC3TTB+72lncoqMDwEW2pTwT0HJww3nXc/6Zm/mLn3+bH+/6Pso8E2YdkYtQjQuRssnK5ftxc36YqQhdbdFljg6zRNm5pIsCPwisTydps3HFVt71ov/Dgw9u4pFdBxkbW8mx5l7U66JeAeBWP4W1Q4c2lPFL13L+qXt44H3vYOrZn2OMwSV554pB80pxManzKyEiNXx/GGsmcJ3LedNrruMDHziR9pEuqzcHfO3Wx/nUv32eIJghSpJ0p0mCZ02hfpXiDlhs37uaFpjkXYZL/5flTyXdLeevuYqXveB1vPfmf+bOY99EzFGaOknHzZHQ7qUrSwupS79s+T9bTsxkmL1vfVpJzBVnvYq3XPBpvvs9w4Fj04zUqhxu7AU/QiUzcaq9s8wEDteA1S/cytlbtnHXe9/KwrFfp8LXrMKhkORRyTpppIrYOr6/jMSdxMjY6/jADS/jLb9fY+ZIh03rQ776b9t53yc+hfX3kbh2L82JAZMfwlooSErh6MUQrwMiTQaqLvU5ZJVa7+Gwxju/8ntsn7sTz7SI8zOktMBmoCxESq5LXiRcbB0tdmWmPWgBnglpJgFvf8Uf8MoT/4Sv/MssjWYD33ccbu0Bm6RFsS7J3O405ShicS2fDVc+j00r7+L2D/03us09iPFQp4X+ApPVLacV05ga1h9CzAQdXsB5V76Bv/yzs7jkEmV+JmL15pBPf/xRPvkXn8Xzn8S5BRxxFnjZrBEjLYfve3IZ+K8FRD43B2m/nyulPLTXVkOp/MNpGin/fPfXgRhffBInGPyBHHC5/1eK3pTmgtfsPMhNlS3AGz6BqWJcFZNM8On//n7Ol2v58hcaWFG6do6Z6AAiSZogcQk4MGIw1gcTEHeH2HzFRYx63+OuT70bdTOIeKhzfTdcTabxPkhanm68ERJ3KmbNa3j39S/lw++os2IoTcA0mz7vvuFuvvWNfyCsPEEczeG0O2DvSXvgpJw40rxHrLgLBMGJDjQrs9gcSTEzEGEl9YZijQYalJdOvfcPd+kVa4Fg1Msyb31ozxBSsXVcUmOichaf/eQHGX/8XL51U5eqpxxwR1lwRzGSgKQdiqKCcYLaAEuAxss5+QXnobN/x6//88OpVorNWoay6rhc6yVEvBrGHyJJ1pBUruS833wjf/yeLVxxFlSIsXh877aID7z/++x67N8JazuJOjOotjIFy3ZRprhpOZAZcKcpuqHSz+9qsTf9OQIwLWdx3aKGcv3/Nkin1Q1JlksN0mY/bFq+TpwJ30tL5L0hNF7GWWuu4gufeS/u+2u57asRQRCxI9rHArNZj2T/74wKnvigIdasYutFp3P8wIfZ98DfIOKn0IBq1nljss5IDzEVxK/h3BiJO4cNl7yR33vPlbzkZQE1PyLCZ+qox6f/Zh9f+cdvY1q3ElT20+3OAa3eZ9CCkiIOz5jSbh8A48p+kFPNDq5+kltLnd4FDRcZMCXPXUaeJ3zSeqI2PqNUmQCELlN0WUBxWV9agEeVqjcC8SquOPPVfP5z72DyizUe+FZEUk94pnmciBZC3gBhsSo4DNYGdJ1PvbaJEy9azZM7fp9DT92MMSHOJf0+YU1bVMWEiFfBRTW0eyprznwVr7z+N7nk2gm85QmznqMa+/z7txp89q/u4Nhjt+D7j+N0iiiaR7Wd9oLherFR7z2sBc8UepP7bVUeS7A4xJouwnO7KsU2dx2Ijvv+riiltqeYLtCkLusZ4yQSYuZ1Lw2OoCRZWB9kFdp1av4YXrSZ11/9Zv78z9/Akc869t0Z0xmy7J6aJ5JOgQ7AZEVUgjUB3Shk7fhWNj3fcM8jv8mhfT/HmBB1Sa/4StXD2AAxPi6qoslm1p7ycl7ye6/n5FefyOxK5emKcrpadv28zZ997j4e+dlt4B7B8w8RdWbTHmHtFIRfrOnIsCJjCyaobI6XgKMdsSpJ5jIuIq7QxUQWvVxYbtc1bYwTSXPCsabB1XJzIqt5HopyWB9hWp/OoL8gq7fMkvcyRM1bTi06k+vf9Hb++H9eyvFPx0xug5nE8OxUhJOoV+qd/p3iI/gmpBNXOHXdKaw88xC33P9aJicfw5hKismQNumJ8dMKiCSA5EROPO0aLnvDa1l9zVkcHINfBbDFCfaBWf7piw9wx4/vgsbD2PAwzi0Qd1uZ4LtZNZwrunIFj8qmXRg2c0OlfOZ6LKo1yGubk17xUFqjSblIvMhG0tsV/So7i49TiGizwj+J08KrIfbZ0f0ZR92vs78IMnS/XzlRkRGqZgVj0fP50Pv/iLe891Tm/yKisd8w1RL2HXY4ogyLF6x6+BICIYFU6CZ1nnfSiXgn3MfNd76O+cbBTPgJxqSVaUli0aQCnMQ557+C81/1Wirnn8ZTBnZ24KQurNlxnPv+/Rfc+YPbSZrbkaE5xG+RdFtpd3zWeCeF3oa+yTZ9jyc3QdYUiEBMLzL2FncoOjCKy2tolKXbhFRLrla+ra2kfcVt7TDqr+PK8TdQc6u5Z/obPBv9PPvrsPBKtn/YyggVGWdlcjGf+NT7eNX1G2n/U0z7qOH4HBw9rmAgSXKjY/GkQoWQkArqRrjwvHGOjv0XN93+ZqK4iTE1RBRrAhIHEFKrnsnFl7+W0654Fc21J/JoG+YOwZYJOGXvfrZ988c8dNutRMkzUOliajGu20Hzvl/intZrCZoucFDk7mZW7Gvy3ZAn5TPl9SjV9ristUh76fYyGYwstveFRIwvIZEqUOOV63+Ps4IXcc/kj/nO7GeARqbx/b83Wc29JaRiRgjdClbpJXz2n9/HVVeuZ+HzMd3dhmNHlePTSpKtuZG0fCagghFBXYhPnUuvrvJg8rd86bYbMOLjeXXiOMO0GGPTxot5wRXXMnHalezT1fxsFroN2LoO1u97nJ3/9B1+eP/PSDgMfozxFBenFd4ZktdvtlbHEnXaDLIOqAji2dQE9XZGv6V2yZSko1ziV1wGLfjweR7ASoBHQFPhzNFLeduW97F/8jD/sPtPmHZPpJ0mGuIkKZipvAu/QtWMYN0Y68OL+bt/+QAXrl7N8U/FtOcM00eUyWmlGUNHQUVS0gStYqVC7ISx4SrnX2P55sH/yTfu+XM8M0TsElwMQbCVC8//DS66+NUwdD6PHqpw38MQjsHGiSb28C/Z9vVv8uzO+4Bp8NKcs3NJ5i3pEkJfqg1kCVQl03rjGYyXdewXGwgRPC0FYem2cerSTkYWB1JS8GUFj0BCnHrASv7wrP/BC6ov5qanPs9tM58HEqyEvZ4BUVMSvkeFql2GJkOcOHIJ//LFj3BqZyW7PhfRbBpmJ5VGCxoRNDoQa5obDtUgEhKbhPXrK2x6YZu/ffRt3PbQl4ERYjfKSSdcwAsveQWnnHg1M3ObePQpONKG+io4c3wX03tv4aFv/hfHJrcBXbBprb+6FJVNjzq3RCykJQ+n1HjWo/vpNS70XFIjgyWUGRoqhUrdvBDQad5iNJhpkgJdmUdgKkQuYPPQefyvSz9OZ9rynvvfxDHuxUqK+Sc9FHQJzbfLcMkwZ6y4nJv++n+yZv84T/4wYm7eMDsJ7bbSTiByQidWEuOwFRgyHrUhw4pVPlNrd/CH3307h6bvYcX4lVx83pVccd7LWe6dzd49IU/cnSbuV6xsUE/uZsfjX+f+J2+lHR1JcX3jp4GnS8q6rTnyoqXIf5G5MRaSrP7UmEU8YZolcKxkHlKxez+HIrRkhfJybZYwQTlCk9b8dFyFl2x+A3/+whv53n2/5M92vB2V3VgCkkx7ymRPNqO7CajZZcRJnbPXvpCvfOJjDO8aYdsvImamDTOT0O1AJ1a6mb9jjEc99BgNYd62eKb1DN94+k7uffTrnHHqJv777/4pZ60+H3d8OXu2w74usAxWrtvOUwd+wJ0/+SaHjj6SleFV0phAXXqwLmXDpVCLKkt02YhJs2ZRG7PsVDCCm9mWlR8WV1EyWop8sQYSMktVNLteBqpMxtcXfhXnVvLOC97Fh857O3/1va/xNwffh5gDGOcXXNi8Qdr0eq0sITU7QjepcMHGq/jSn34M/4lhnn444viUYeqY0mo5oi4IPr4nVEJYkBaPzW/j4cP3s18OsPLkGhe+eB0fOucmNpiNzO6C449BKwB/xXGOHb+dex65mcd23kUUHyng+RWcSwW/iGdiMHqXgcd6va0e4lm04wi3/Bajl76CY1//k6wpRHsdN70SfGsxvi0EaH2N98pKniKSzmmBpE+yxESKsYS2jiSree+LP8j/OO21fOI/v8Pnj30YYw6izkv1tReQlYXvUaFml9FJQi7e/GK+9P7/hXu0zjPbukxPCTOTjm7Lx4vACsy5BZ6Yf5In53/NYfYzvmmYF1x7Ch+56KWcNbGRyoxh4QDMtqFZb7GjeT+3PfEt7tt+KzOzT2e8EBWMqWf9W1EvaNRBbwXKHsoSBCBopvVq0M44I1f8Huuv/+8887F34pqHwPp59VjBDbUYz8caCh09srg4t+Qeiul1APZ7WCyhraHJam74jQ/xntNew01fe5h/OfZXYPagzmR4TGrCim1PNuuzqtlROknAJZtexD9ffyPxExWO7otwUYDXhgowmRxnR/NJnmYHc0wyvmmIK67cylVXvZxzTlzPMi91VuYm4XDkuL/1MD9+5Ifc/vCP2X/kEWABCLAmSCMb53Cu4KtrP5NHqc2pWOo+yJ7opd3zImg3xI5dyOrr3sWGt13Ers99h/ZTP0L8atqMnf+tyWhwbAXx/TQfYIO0jrIIRZRZErXnbGqp1FAITAWXjPK7L3gHf3jJa7jvP5r8+5Ev05BtaQ4VM8C0ZQqETxUqsoxW4nPp+pfwb+/4OJXjAdOtFCZ/+ugufrXnCba3nqJpGmw8bTWvuuJMLvuNUznj7HGCelo9zTQcP+h48Kmd3Hbvbn5w3808uee/gJkUb5IAkVrqRLi4yM5Z6KgRNOtB06zpWnvRq+0viNh+25MB7QSIv4WVL3od47/zOobPGGLu0SmOfe2fEC8j8oN+M6B4YEKQEOP7WM/2y1LEPNcOKHek5KUeFgNa5dyJF/H+N7yZvd9U7jmyjX3JEyDNDPemQGtZaHKjQsUsQ6jyitNfwd//9sc4vnueXz72IPfv3sH243vQIcfJ527m9y57IZdcehpbzhmGjdmHWYDGM8rDDxziR3fcx4/vuJO9u4c5yk+BuzBSR6SKaoLTOPNcpJf0z01Hr40pC4Z6lWp5y5DYQqRqUy4IEbTrgW5i7fkvY+3rX0nzjHV0uo52A/Z/+d+h9URaL+kKKKjYLNsbgFfH+iGeV2BplAETJAO93zkboWAwavGsj03WcP1v/w52T8iBp+HownRKvqFxyv2D9ugqDR6ehBhNIWWcT43VrPG38o4v/CV7GsdZvXol515wMq879zrOOW0TqzaEMA6MpQ0t8087Hr3vELf98FFuv+NhHtp3H3MscAKvR8ytWLkHddW051gp0FT2TYwWmv168ECxdTUvlhUvNTMSZDYeNKqCdwJrz7qKE172ErrnbuRAC9q7OoycENB88Cnmbv8q4muhfigTvvipuTEBSB3rV/A8kxJCiSmdP95Agiv9Ek56mSIjFk18to6eweXPP4P9/xEz37SsTU5nTLYypY+iTPapYUhrwTuadhyPmGFWj27itInzqY1VuPbcKzl/01ZOHF+BHcmaNEbS9z6yp8PDP9rL7bc/xl33/JqdR3eywCQxUwyxjivDj7Mz/hxHkm8jhGlwN0Asq71MVFGri+bF9iBixGbd8al9d7GPRhMwfBabL7icrVdfQLR1BTsaMLMzxhOwyzzqFWX3TX8PHCrnAHp0aJn5sRVwQ/hhlSDIGjQGWEO8QWZZ0T6qmXIZGBI1bN16AismAvZ0uphQmZhfw+/yUZ40V7Df3k3DHgLboRZUWVFbxYZlm9kyupVTlm9hy8r1rKuNUKtLul0rqZZ3BZ45dJz77tjBXQ88wa8efZw9C/toM40lJvQCNJlltVzIFeMf4M6FG9iv38MzQzjStCPk5SO2x/OQJsP9Phdc1hjXWyAljXUSD6UGLIdwEyMnnM3pF13A5hdsobUm4MlJOPBsjGuB8YSu51h7kkf3tp/Q2PYTJFA0TgqeUqb9xs92QRXMMH61QsWnoAx9xHRRbSiFRvoit+3M8VmCNbD6DGgfgTCOGZ1dx5l6HdZdh28hEKgZqAvUIxhpwogHFQMMp9chf57HJvdw/73bue/xJ9n+zNNMuqMktPFwWAtVMYjWmIvbnFF/DS9e9zvcfPhN7GndlyaMWMg+W5g14PnZ/QpomN2vg6uCVDJBVFAvhKAOlSG8cJiR5atZs+FETjt1AyefvZrhk0IOePDowYRn90U0ZwQ/FroGElGCCcsqneXhL/092Ebm9Wgf9ydbAAnBVMDWQIYxw9Xs/M12YQFJ9haXmKRuaF4r51yCbxwPPXsv3/vRo7z63WczOgLHH3A0DkTEc4prgqeWwLMMDcPQKPirQMdh3+hR9raP8sjeZ3jojqfZ9uyzHJo9SJsGHg4PqHqC05BEU/NnJWTBJVy+6rVcc9qV/MMjb6LjZnjpme9k9eqNVIfW4IUjuKCOC0O05uPVLCb0MKGH71ls4GNDD79mCSsBge8TVCr4YUi9FrJiVNiwEiZGoWvh0TnHL/fH7DsInY5QrVg6NSUyaUxCAKecazj4qZvoHHsMCZJM++mbNsk03wSp+bE1MHVMvZKdz17/INZSYVY/3WKwKcqpJouKHZHrYMwR3v+hj/LoI2/mlS+9mHXrV7K2UUFmIV5wNFttptqz7Goe5unmM2ybe4aHnrqPg0cX8Oe30mQWiLAkhEYIpU6iDqfgkjRe8PGxUqPhlJdueDmXrfsNvv3rr3Fq5aOs3bqR2cix/1DIbDOg2a7QjqtEWsWFIVLPzpMhMCNgloE3Cv44VJdDfRRGPVheg1HjOM13rPBSa0gbKh1YVTEcHYN5lAWTxlVhLETOccKZHssef5gHv/MfSODQJCqkH3O7nwnfhKnwbR28GlINMCZ7QWMoUrJ4FMqe8l50o4LJeZVxJMS03TSJdPjL//g4f/8f46waX0F9KEBwtOMGM81ppluTzLans9zvFGNcyIW8i2nZR9WEdGgQu4hE+8hoSjmQVhkbanRdyLUnvYjVtTO56YGf0pQOzeZ2bjv8a2KGMYxgWI5hBKGOMgzeEC6opUy4NYsMWWRYMFVFUiXE1EBqBq8uVJfB8HI4YYNw2UnwhhOFC1coTQuTAvMedKqKdIV2V6mNCucua/Pdj/8NmKmMmtgV7H6u/UFmelKThwmhMoIZqqa/b72C91U4hHWgbMRg8NXv7YycbsZphGd9Ftw005PbiCajjAfOZcdbSnZpTcSInsPrgs+yu7uHWMElIZ74WHIf3GI0Jcq2VEGreDLKi0+7iEYc80+P/S0dDma/O8qQGQNZhuowjhpKiEraj6BGUgo0ydhUVJBEesTmtDNYvwvdOWX+IBw2sPMh5ecrDV/aorz9Mnj11rRDpxMK3hDMdEGM43kn+PzkXV9h5tkHMRWHi6JC75TJDEnR9lfBy3bAyDjUvZS2QEy2cKYcCfcJn6RXzeBRyRoTpEAvCXHS6RPOZbQXWqgVSiTCuuW8e/wfODY3RqTPMiRribSD05S2USVFRUUCIMRohao3xtkbN/P09H7uPnw/vlh8TiAhwFFBtQ46jMoQokMkUgUqWFvD+SEEHhp6qC+pN+CRLkxOl6oZjTOKk/Rn11CiyYSn9hj+ZLfhpy8SPnypcMW48ngHFiLHunGfx761gwf/79cwVYeLugU3Mo8hgr7baSup4P0RsMOwYgJbpVwJWKDX9BgktFPFIgRUMjaSYs643zChqqX5FWDwxaOtFf7s5E+zpXUhOycfZ0JOoqkLREQkknay596CECJUqdg6K0aW8eihQ+xrHWPCnESkEKuQ4OMIcVSBOqpVnKmTGB/n+bjQwwXgKoJWQKvgaqkzpIFCRdEwbVdF0orFuJfcynLgXYW98OPbYH9b+KvL4KUhdEYMe/e1+dePfBkxh9GknaUmpXzwmrBvckwNvNQsEozCxATiZT36eT7gOdFQ7afJQ6lkHGmuVMtYmiRRgG59Ceiq5dr1b+NNZ72e7327zUY2MqcNQhp0pUtElFEK2LRijSEMdapumNmpDiFVTpNTiBUSERIjOGtR6+GsJbagAbgwba5zFYgq4AJIapBtEnQIqKV9GC7MFsNLN3jk0sxa4iDqptT4TlLP1R+Bg234xGG46WQYmoc3/uEtNPY+gDHN1PT0YqZi8W5QOHyr6S6QKgxNwMhYWkjgWMR9Tb82tJ9BEwUrwpAZxSRBmq4r1DT3GjmkT+9lxUfE5wR7EZ/4rfcx8+uEieXCULtKK64TOUs7UzRnHVppYWpNtNLG1o8hwV5s2AVfSWyC8x34ivoO5zsSA4lVnBWcTRuynWdIfCHxDS43O4FBAyA0aS+YkTyLj3hpjjZyrkcX2HKOdpzQSRwdlxBHin/Q0dqT8IffEp76xWH23PlNjDmC67T6HS49+MIvuJ6Z52PC7KoiyzeggYfn5V8+T+5rr9nFK4/SSW29tQk1VmCp4CTB9FiqShnnXqmhLxXUTfDRN3yAzZvG2Lkr4rwLQo5NwzNHWjw1uZtnmo9ynMeZlaeZjw7Smp2kPTtH5Jo9Yg6naY2plojhpNCp4hUIm7wSeVPp55yVJAfalHJFmuad30naFKhxpmi5ja6k9DaBIF4TF81nFPQ5E29m9yXIDt4U9Uztf+YBeSMwvh5QKnVBWwpJO/Og+oVcXrkDPqUZE9thRTiO1xkipr2I4aNY7++bgMgFvGz9a3nLOy8l2gvxavj+fXdy6zPfZ9vcL5nSnSRMpmYroSA0s2QCRAYav7UY7GjRj06yTv2MmqYIuJXsLf0WoRJHUE6+WqxsAyTGMI86xXWz53ufwStof1Cw/5Us6q6lzRzLT4Rlo2Bjlo14RM+6lJFFO9lOcPkUpUJRLg6LoytzTAwtpzo9ToMZLB6OqERZU+yOXMZm/vrGGzgynfDZf/4uN9/7f9kd3wtMZwCHj8dwz3RpPlNFiof5QBtI1kGivUxdhlP1Ej5ZIYEz/QxXMYU4kHkq12RqobhMC4vS3+MJxQUsAnu54DPtl6Ltz7TfXw7rTk/bo+qwYTkcnuxAtJAm8F3Sq6n1ygN10lK7qegoK6sjrJATaLEfS9wrByxSjVljabuE9139dh5/Yjd//H8+ztPR3fi0CI3BabVXkuKy3l/VAtWB0iNlRQuMt73RQpQbOApdZkqZWbE3+0wyoK3npxcqTKRMoFamWhgceWX6r9HbWV454JJKZoLq6WXrQBVZfTasWI5KTHWlsGkEHt3bBjeXFQH0KfS9/ldLeS8tyrH2ISpVx8m153Og8RC+KI5uT5i5pkSuwzp/K9t2PsInf/YBDE2qxid2SuTaS0zIK4R8UhzbpyUNFS1UI6iWsnWIZomWsucmhR3Qi2wyqeuAl6csotIdSMYXcwYFzTeZxkvm5Zhq6m7mrqepQW0TbDoLMQk6JGzcApUIdj0zBUynjd+FaRqGAoezI0aly5weY04Pc9GKS6mxnpAhPKpYgowlsD9Vbzrey7f2/R2eWcCI0nENkoxBpD9AoTDWb+AQz6up80o7Sv245Yp37fWFFPoXhJJtT5u8tc+AuajqY6nKNrMoFVkKsvLDVsJU+LnNNxnO4Q2DHQKzAjntSlhWgSrY5cLzTxUW9sLk7sOIzvSGOuT0L0ZLBNsxji4RMzwx+RiXrNvCJs4lYBmhjuBTxcPP4oP0/6bOYQWci0m0059eUeqikYI3k1FFlgRd5PsfLAIeOESl35+cL16vqU8LBQw965KPM1miMq2k6XneYOCQzTXeVDOtr2X3C4/ZIXBDyNYrYP1qxI9hmbBiI5y/Rnjs/hZM78Uks9lMmb47aigQajvijHRunoeOPMzYCuVFY9dQYQM1M0Yg9WwnhBl1fUrNhGqJLY7nKMMraltx7CHF1GH2XNpd3j+Ae9yemuV4SzWWDLzv4veXHmpp+h6YFpDMXOAUDtdc63v2Pl+AIbAjYIZTdzOuIFteiDnrdMSPscsMdgU8/0xlvCPccdshiJ7FRQvZApTOAC2RsMZ0UNtif7yTB+a2c90l5/LgDy5jt7QLpdildo7eeJB+Ul8HsswsKvsrDeCUft+xDpCA9G1/kVxUSq/T62rXgbxwRiGjxW6dXkxgBtKIRdNjC8FWvgPS4CrH+LFDqemJ65gzX4S9+HwwCVIXzDJYvQlesUV46BcJx5/YjnUHSeJG1luQmiBBsUbS+QGUqNoNnhjmpoe57nXnUntqPU/OT+JMK9V2cQNU8DJAymoKtaBSYg+V0vMFlq5F5e5SLqISWTQgVLNhDTl7rva+h82eL5qYQhI+F7IpmBv8cjoxa1PtYzzVvs33h9NdoOP4F70c/5JzsWGCt0yorhDCNfCq85QLKpa/+OvDNLbdCq0daGcynTHmOtloK4c12QAHKYBqBkNofWZbEeO1k3njSzcye/cqDro5RJLeIVwerzMoWFOgICguiCmNThwYIFISsgyMqRJZXLEmvTKTwnuKlBPzvcDMlqog+jCy189k9Wx/IbgyQwWtr0MSIEMnUb3mdQTPPwmbmZ36OFQm4MJT4b9tFG7+vuPOr96FbdyDa+5PZ4sl+S5Isupx5MayMEyPFdy3wsGdhotfciaXrF1Je/tqjidR6gqKLbiVA/zPS152YCJreVAoAztGl5hTzGBZYY/wYzGvdN93twPupB0IqnLt9/rBVa7xuc23I6m7qQHoEHbrFdRf+RrCk8awQUw4JtRXCLVVwimb4V1b4MBewyc/+TQc+CHaeAq6x0van4Z6DiuYG2XRAqS20WDo0OLwr4d42Xu3cvLQMsyz65jp+P1BbD3SbNNbCHqLaAu3Zb6H/u4oziguzi2WUs/CIlPWm6xneqTdJYgj13y8AnLp9+kDSpqf+fhUytCCHco8nLQwTSbOJbjsWmqXXYi/zGKrCbUJw7JVwvga4bR18LaNMNIxvPvG48w9eAuy8BDaPATxbMaWmGp/PgA62wGDw0BMz7W2VpluLjD3yCpe9Kdr2LquSv3J9cwtjJCIxRrb42HoC7rPXJ6P/ehXy+XjQOyiodAMLJAs6THJQJBUSG32hOsNgHO5nS+6mbmL6ZchBVPNAi4/9SvMEDJxDt751xJceg3e+jG8MMYfgaEJYWyNsHEtXLJWeOuEskoNb/2LBZ695UfYxl2p6elOQbJQ0v7cXbeCuXGJHpi+1qkgNuLA5AzR/Ru56E/HOelqy+qn1+AOrqHtQjAmG3WbFTthswHPfm+ecF6qmE9mze/357J4BSp4r3BbvGyWQyr/jpKZkfwgzUtVci3HL9t4ExRghEpf4JisxDCA6kZYcwVy1m9jz70Gu2ElNkzwq0o4bhheJYyuFk5eJ7xmjfCWESXuGK77TIvHv34bduEXJI090J2EeAFcq9TSKhmNcroAQon1tjxJOyXkwGuz9+gMje+u48w3jXPiH8GmhWH8J9fR6A6TiGBsPgQupfMy4hcWIigsSPZcb1F8rKTcy+lzQRZ1h9ltfoUIYXZbybotK0hW6SWSP15BJH1epIKYDCST/DYn0S4AcaYOtc2w8nLkpDciW9+AbD4fMz6GrSR4FUcwaqitEOorYNlqOGMdvGUNvLYi3HXE8MZPz7PzOz/DLtxOMr8buscyctRGJvx+k19v2pNg0l4yLbqQeWFtNtaKOhVGGbPrmUjO4SJeyhs/fA7n3OAR/8Lx0GcSbr1vPw/zBIfYRotDtJkilgaJdEnopqyGxP1p1+rKTKSSVSJlPBXag4FKc7cHRmFmf5P1NaiY/kQxkf5wIHF9ti/xwdQQbxmEa6F+AtRPhOEtMLIBqQ2l6QCTYEKHHRH8MYM/mpa51CZg43q4agO8YTksU8PnboPP/ut+3GO/xC48QLLwTFq9Fk2npifLA0g20LNIxTYw0Nn0kizSayFNy8t9alQYZcRMMMqJrHcX8oLNF/KS927k9DMD9F54/Odd7ty1h4eO7+DZ5i4mk8O0mKZLgy4tIlqlkScsMTFVB4Y6UJqXJAU6e0p0YtorSzRAiJh6pv11xI6CHUX85RCsJamuIq6MkVSGU0JS30Cg4CcQKtQNUjeYkZT4tTIBY6vgxI1w8QmGF40JKxL4yb2Ov/v2DLvvfQqmHsA0t+GaB1PNj6Yz09Mu+f2UGru1Vw06ELJL4RDN+7pCfGoEDFGVUep2JUPxZiY4lS0bNnPRVet5/gmrWO+GcdMw1YQDCzMcbkwz32nS7kS0Ol3aUUI3ckRJOp48cUqsECeO2KWklQlCnMHVTlIwPBFw1hKJkBhQz6T3xaLWJzEVnA1xtkLi13C2jvP9NFEfQuKnueO4khK+uhCS7Kgw1dTV97Jqksow1DKS71UrYONy2FyFFR2Y3N3lrrub/OCOSQ5s2wdzT2HjZ0haB6F9PBP8HMQN0Ez4Lp8n3Nf+3ggi6Q0HKU4RKo80Lw55y8eaB1KnYoYJZBgbj2IYZYhR1oyPc8LoOBsr40wEy6maGqqWbhfabcdCK6HRcTRjR8dBpI7IQeSUrioddXRwdLLhzglCRx3djMqvQ5xxKyZE0iWWhEggso7YKrE1uMDifIsLPST0oGLRAKQimKrF1CzekMWrG/y6IagbgrqlOmSo1wzDVctIaBgSwZtPmD3S5uDuJk8/Pc+hfdMwPwMyjTXH0e4UrjMF0Vyq8UkjdTfz9KPLVEqTAu92cdZlAZlh0YyXYpCUmyM/mwcc4hGm5slU8U2IJD6xGrq4jHOOUhe+ZomdnD/O9c6E4tS9XFMG51Amfc65EqVlOUXazw97hWYJW3ZPi24pNnNBc+8o6McG+fPGptlzP0FshJEIF7fQuJkJuwFJKzU3SafPJZGjnpr0pufp4AzMMm9VP9WXj4uS0phz22s7Mr2uR7/HdNJzP6VPTqQDXBS9+cF5L7Jo1mChhbGHbmBCni56rHwuaA9Yy4E4ZYCfp3TZQqBm0v6t/HFj+zBHbwR6dg65JG1F0jhFNV030/JO9nOnp/HkM4TVZftYB+Zg6iJW0CUI9cxAF30OOdjCQW1LgZcsavksca0PHLw6MMxTB3yewb9ZPGV4MbWaGejrLbKTDHI1mHJeQIqPFcmVpJDEz4SqcX8h8vv51fudZGCE7cCo3cEFKIdiUqJXHIQF+hGrLWA4ZmDQpiwSlS4xeUkZmG60xIfV/y9/42ICkcHGk0WJn3zYWymHYcq/X1qwPkNkL6WoyWIzU2JR0dICKIvH7EqRhJglouFF2jVAJVm+LwMkH4O7wJXpzxYJWpacyKQDQ6t0YL6wLkGWMThzrEw5UhTy4KKZQkO2LDE2vUjeoX1YIUsxCjnrrivMOV6CfUzy0Y1LLkAh5Tcww710Vgxg+s/NHiJLJOhZpOXl6dgsEj6LHi9X7El2nlAYHF7iuCgkc0qLI0t1yS81SloHmIS1vxDSL7UpRtjy/zGYCvw/aynTg/Fn6mgAAAAASUVORK5CYII=', 'xxhdpi': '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', 'xxxhdpi': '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'}
for d, b64 in ICONS.items():
    w('app/src/main/res/mipmap-%s/ic_launcher.png' % d, base64.b64decode(b64), 'wb')

if not ENABLE_A11Y:
    import re
    mp = os.path.join(OUT, 'app/src/main/AndroidManifest.xml')
    m = open(mp, encoding='utf8').read()
    m = re.sub(r'\s*<service.*?</service>', '', m, flags=re.S)
    open(mp, 'w', encoding='utf8').write(m)
    jp = os.path.join(OUT, 'app/src/main/java/pk/lexi/app/MainActivity.java')
    j = open(jp, encoding='utf8').read()
    j = j.replace('return LexiA11y.inst != null ? "1" : "0";', 'return "na";')
    open(jp, 'w', encoding='utf8').write(j)

print('Project tayyar:', OUT, '| assets:', ', '.join(found))
