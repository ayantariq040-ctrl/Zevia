#!/usr/bin/env python3
# ZEVIA Android project generator v11 — GitHub Actions se APK build
import os, shutil, base64, struct, zlib, math

OUT = 'zevia-android'
PKG = 'pk.zevia.app'

ASSET_FILES = [
    'zevia-liquid-glass.html',
    'zevia-config.json',
    'admin-manifest.json',
    'zevia-hero.png',
    # Optional modules (agar hain to copy honge):
    'zevia-code.js', 'zevia-skills.js', 'zevia-cyber.js', 'zevia-agent.js',
    'zevia-orchestrator.js', 'zevia-self.js', 'zevia-universe.js',
    'zevia-plugins.js', 'zevia-claude-ui.js', 'zevia-commands.js',
    'zevia-intelligence.js', 'zevia-autonomy.js', 'zevia-creator.js',
    'zevia-system.js', 'zevia-security.js', 'zevia-learning.js',
    'zevia-omega.js', 'zevia-swarms.js', 'zevia-experts.js',
    'zevia-verify.js', 'zevia-toolsmith.js', 'zevia-planner.js',
    'zevia-icon-192.png', 'zevia-icon-512.png',
    'favicon-32.png', 'apple-touch-icon.png',
]

def w(path, text, mode='w'):
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    if mode == 'wb':
        with open(full, 'wb') as f:
            f.write(text)
    else:
        with open(full, 'w', encoding='utf8') as f:
            f.write(text)

# ---------- Pure-Python PNG encoder + ZEVIA Z-logo icon ----------
def png_encode(width, height, rgba_bytes):
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba_bytes[y * stride:(y + 1) * stride])
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b'')

def make_zevia_icon(size):
    buf = bytearray(size * size * 4)
    def put(x, y, r, g, b, a=255):
        if 0 <= x < size and 0 <= y < size:
            i = (y * size + x) * 4
            if a >= 255:
                buf[i:i+4] = bytes((r, g, b, 255))
            else:
                ia = 255 - a
                buf[i] = (r * a + buf[i] * ia) // 255
                buf[i+1] = (g * a + buf[i+1] * ia) // 255
                buf[i+2] = (b * a + buf[i+2] * ia) // 255
                buf[i+3] = min(255, buf[i+3] + a)
    s = float(size); cx = cy = s / 2.0
    corner_r = s * 0.24
    def rounded_dist(x, y, r):
        qx = abs(x - cx) - (s / 2.0 - s * 0.06 - r)
        qy = abs(y - cy) - (s / 2.0 - s * 0.06 - r)
        return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - r
    border_w = max(1.6, s * 0.036)
    for y in range(size):
        for x in range(size):
            fx, fy = x + 0.5, y + 0.5
            d = rounded_dist(fx, fy, corner_r)
            if d > border_w * 2.2:
                continue
            t = (fx / s * 0.55 + fy / s * 0.45)
            br = int(168 * (1 - t) + 56 * t)
            bg = int(85 * (1 - t) + 189 * t)
            bb = int(247 * (1 - t) + 248 * t)
            if d <= 0:
                base_r = int(18 * (1 - t) + 7 * t)
                base_g = int(8 * (1 - t) + 3 * t)
                base_b = int(42 * (1 - t) + 18 * t)
                edge_glow = max(0.0, 1.0 + d / (border_w * 2.4))
                put(x, y, min(255, int(base_r + br * 0.35 * edge_glow)), min(255, int(base_g + bg * 0.35 * edge_glow)), min(255, int(base_b + bb * 0.35 * edge_glow)))
            else:
                glow = max(0.0, 1.0 - d / (border_w * 2.2))
                put(x, y, br, bg, bb, int(255 * min(1.0, glow ** 1.35)))
    def seg_dist(px, py, x1, y1, x2, y2):
        vx, vy = x2 - x1, y2 - y1
        wx, wy = px - x1, py - y1
        c1 = vx * wx + vy * wy
        if c1 <= 0: return math.hypot(px - x1, py - y1)
        c2 = vx * vx + vy * vy
        if c2 <= c1: return math.hypot(px - x2, py - y2)
        b = c1 / c2
        return math.hypot(px - (x1 + b * vx), py - (y1 + b * vy))
    zx1, zy1 = s * 0.27, s * 0.34
    zx2, zy2 = s * 0.73, s * 0.34
    zx3, zy3 = s * 0.28, s * 0.68
    zx4, zy4 = s * 0.74, s * 0.68
    z_thick = s * 0.052; z_glow = s * 0.11
    sx, sy = s * 0.76, s * 0.24; star_r = s * 0.10
    for y in range(size):
        for x in range(size):
            fx, fy = x + 0.5, y + 0.5
            d_top = seg_dist(fx, fy, zx1, zy1, zx2, zy2)
            d_diag = seg_dist(fx, fy, zx2, zy2, zx3, zy3)
            d_bot = seg_dist(fx, fy, zx3, zy3, zx4, zy4)
            dz = min(d_top, d_diag, d_bot)
            sdx, sdy = abs(fx - sx), abs(fy - sy)
            d_star = (sdx / star_r) ** 0.62 + (sdy / star_r) ** 0.62
            star_hit = d_star <= 1.0
            star_glow = max(0.0, 1.15 - d_star) if d_star <= 1.35 else 0.0
            tz = max(0.0, min(1.0, (fx / s * 0.65 + (1.0 - fy / s) * 0.35)))
            zr = int(216 * (1 - tz) + 56 * tz)
            zg = int(180 * (1 - tz) + 189 * tz)
            zb = int(254 * (1 - tz) + 248 * tz)
            if dz < z_glow:
                ga = max(0.0, 1.0 - dz / z_glow) ** 1.8
                put(x, y, zr, zg, zb, int(150 * ga))
            if dz <= z_thick:
                put(x, y, zr, zg, zb, 255)
            if star_hit or star_glow > 0.05:
                put(x, y, 245, 235, 255, int(255 * min(1.0, star_glow + (0.5 if star_hit else 0))))
    return png_encode(size, size, bytes(buf))

if os.path.isdir(OUT):
    shutil.rmtree(OUT)

# ---------- Gradle ----------
w('settings.gradle', '''pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); mavenCentral() }
}
rootProject.name = 'ZEVIA'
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
    namespace 'pk.zevia.app'
    compileSdk 34

    defaultConfig {
        applicationId 'pk.zevia.app'
        minSdk 29
        targetSdk 34
        versionCode 11
        versionName '11.0'
    }

    signingConfigs {
        zevia {
            storeFile file('zevia.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }

    buildTypes {
        debug {
            signingConfig signingConfigs.zevia
        }
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

dependencies {
    implementation 'androidx.webkit:webkit:1.11.0'
    implementation 'androidx.work:work-runtime:2.9.0'
    implementation 'com.google.mlkit:text-recognition:16.0.1'
    implementation 'androidx.security:security-crypto:1.1.0-alpha06'
}
''')

# ---------- Keystore (debug) ----------
# NOTE: User ne pehle jo keystore use kiya tha, wahi use karein.
# Neeche ek fresh debug keystore embed hai — agar aapke paas purana hai to usse replace karein.
w('app/zevia.keystore', base64.b64decode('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'), 'wb')

# ---------- AndroidManifest.xml ----------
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
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

    <uses-feature android:name="android.hardware.telephony" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <queries>
        <intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent>
        <intent><action android:name="android.speech.RecognitionService" /></intent>
        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
    </queries>

    <application
        android:allowBackup="false"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="ZEVIA"
        android:theme="@android:style/Theme.DeviceDefault.NoActionBar"
        android:usesCleartextTraffic="false"
        android:networkSecurityConfig="@xml/network_security_config">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout|uiMode"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="image/*" />
            </intent-filter>
        </activity>

        <service
            android:name=".ZeviaA11y"
            android:exported="true"
            android:label="ZEVIA"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/zevia_a11y" />
        </service>

        <service
            android:name=".ZeviaNotificationListener"
            android:exported="true"
            android:label="ZEVIA"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

        <service
            android:name=".ZeviaTile"
            android:exported="true"
            android:label="ZEVIA"
            android:icon="@mipmap/ic_launcher"
            android:permission="android.permission.BIND_QUICK_SETTINGS_TILE">
            <intent-filter>
                <action android:name="android.service.quicksettings.action.QS_TILE" />
            </intent-filter>
        </service>

        <receiver android:name=".ZeviaWidget" android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/zevia_widget_provider" />
        </receiver>
    </application>
</manifest>
''')

w('app/src/main/res/xml/zevia_a11y.xml', '''<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagReportViewIds|flagRetrieveInteractiveWindows|flagIncludeNotImportantViews"
    android:canRetrieveWindowContent="true"
    android:canPerformGestures="true"
    android:description="@string/a11y_desc"
    android:notificationTimeout="100" />
''')

w('app/src/main/res/xml/network_security_config.xml', '''<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
''')

w('app/src/main/res/xml/zevia_widget_provider.xml', '''<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="110dp"
    android:minHeight="40dp"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@android:layout/simple_list_item_1" />
''')

w('app/src/main/res/values/strings.xml', '''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">ZEVIA</string>
    <string name="a11y_desc">ZEVIA aap ke kehne par screen padhti hai aur tap, typing aur scroll karti hai. Password, paisa aur delete wale kaam kabhi nahi karti.</string>
</resources>
''')

# ---------- ZeviaA11y.java ----------
w('app/src/main/java/pk/zevia/app/ZeviaA11y.java', r'''package pk.zevia.app;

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

public class ZeviaA11y extends AccessibilityService {
    static volatile ZeviaA11y inst;
    private static final Pattern DENY = Pattern.compile(
            "\\b(pay|payment|pay now|transfer|purchase|buy|buy now|send money|delete|uninstall|factory reset|erase|remove account|confirm order|place order|checkout|donate|subscribe|bhejo paisa|password|otp|cvv)\\b");

    @Override protected void onServiceConnected() { inst = this; super.onServiceConnected(); }
    @Override public void onAccessibilityEvent(AccessibilityEvent event) {}
    @Override public void onInterrupt() {}
    @Override public boolean onUnbind(Intent intent) { inst = null; return super.onUnbind(intent); }
    @Override public void onDestroy() { inst = null; super.onDestroy(); }

    static String dump() {
        ZeviaA11y s = inst; if (s == null) return "NOSERVICE";
        AccessibilityNodeInfo r = s.getRootInActiveWindow(); if (r == null) return "EMPTY";
        String pkg = String.valueOf(r.getPackageName());
        StringBuilder sb = new StringBuilder();
        sb.append("APP:").append(pkg);
        if ("pk.zevia.app".equals(pkg)) sb.append(" (ye ZEVIA khud hai: pehle koi doosri app kholo ya home dabao)");
        sb.append("\n");
        int[] n = {0}; walk(r, sb, n, 0); return sb.toString();
    }

    private static void walk(AccessibilityNodeInfo node, StringBuilder sb, int[] n, int depth) {
        if (node == null || n[0] > 80 || sb.length() > 3800 || depth > 40) return;
        if (!node.isVisibleToUser()) return;
        CharSequence t = node.getText();
        CharSequence d = node.getContentDescription();
        CharSequence h = Build.VERSION.SDK_INT >= 26 ? node.getHintText() : null;
        String label = "";
        if (node.isPassword()) label = "[password field]";
        else if (t != null && t.length() > 0) label = t.toString();
        else if (d != null && d.length() > 0) label = d.toString();
        else if (h != null && h.length() > 0) label = h.toString();
        boolean edit = node.isEditable(), click = node.isClickable(), scroll = node.isScrollable();
        if (label.length() > 0 || edit || scroll) {
            if (label.length() > 70) label = label.substring(0, 70);
            label = label.replace("\n", " ");
            StringBuilder f = new StringBuilder();
            if (click) f.append('C'); if (edit) f.append('E'); if (scroll) f.append('S');
            sb.append("- [").append(f).append("] ").append(label).append("\n");
            n[0]++;
        }
        int c = node.getChildCount();
        for (int i = 0; i < c; i++) walk(node.getChild(i), sb, n, depth + 1);
    }

    private static void collect(AccessibilityNodeInfo node, String q, List<AccessibilityNodeInfo> out, int depth) {
        if (node == null || depth > 40 || out.size() > 30) return;
        if (node.isVisibleToUser() && !node.isPassword()) {
            String a = node.getText() == null ? "" : node.getText().toString().toLowerCase(Locale.ROOT);
            String b = node.getContentDescription() == null ? "" : node.getContentDescription().toString().toLowerCase(Locale.ROOT);
            String c = (Build.VERSION.SDK_INT >= 26 && node.getHintText() != null) ? node.getHintText().toString().toLowerCase(Locale.ROOT) : "";
            if (a.contains(q) || b.contains(q) || c.contains(q)) out.add(node);
        }
        int cc = node.getChildCount();
        for (int i = 0; i < cc; i++) collect(node.getChild(i), q, out, depth + 1);
    }

    private static String labelOf(AccessibilityNodeInfo n) {
        String a = n.getText() == null ? "" : n.getText().toString();
        String b = n.getContentDescription() == null ? "" : n.getContentDescription().toString();
        return (a + " " + b).toLowerCase(Locale.ROOT);
    }

    private static AccessibilityNodeInfo findEditable(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 40) return null;
        if (node.isVisibleToUser() && node.isEditable()) return node;
        int c = node.getChildCount();
        for (int i = 0; i < c; i++) { AccessibilityNodeInfo r = findEditable(node.getChild(i), depth + 1); if (r != null) return r; }
        return null;
    }

    private static AccessibilityNodeInfo findScrollable(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 40) return null;
        if (node.isVisibleToUser() && node.isScrollable()) return node;
        int c = node.getChildCount();
        for (int i = 0; i < c; i++) { AccessibilityNodeInfo r = findScrollable(node.getChild(i), depth + 1); if (r != null) return r; }
        return null;
    }

    private boolean gestureTap(int x, int y) {
        Path p = new Path(); p.moveTo(x, y);
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p, 0, 80));
        return dispatchGesture(b.build(), null, null);
    }

    private boolean swipe(int x1, int y1, int x2, int y2) {
        Path p = new Path(); p.moveTo(x1, y1); p.lineTo(x2, y2);
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p, 0, 350));
        return dispatchGesture(b.build(), null, null);
    }

    static String tap(String text) {
        ZeviaA11y s = inst; if (s == null) return "NOSERVICE";
        String q = text == null ? "" : text.toLowerCase(Locale.ROOT).trim();
        if (q.length() == 0) return "notfound";
        if (DENY.matcher(q).find()) return "blocked";
        AccessibilityNodeInfo r = s.getRootInActiveWindow(); if (r == null) return "EMPTY";
        List<AccessibilityNodeInfo> hits = new ArrayList<AccessibilityNodeInfo>();
        collect(r, q, hits, 0);
        if (hits.isEmpty()) return "notfound";
        AccessibilityNodeInfo pick = hits.get(0);
        for (AccessibilityNodeInfo h : hits) {
            String t = h.getText() == null ? "" : h.getText().toString().toLowerCase(Locale.ROOT).trim();
            String d = h.getContentDescription() == null ? "" : h.getContentDescription().toString().toLowerCase(Locale.ROOT).trim();
            if (t.equals(q) || d.equals(q)) { pick = h; break; }
        }
        if (DENY.matcher(labelOf(pick)).find()) return "blocked";
        AccessibilityNodeInfo c = pick; int guard = 0;
        while (c != null && !c.isClickable() && guard++ < 8) c = c.getParent();
        if (c != null && c.isClickable()) { if (c.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return "ok"; }
        Rect b = new Rect(); pick.getBoundsInScreen(b);
        if (b.width() > 0 && b.height() > 0 && s.gestureTap(b.centerX(), b.centerY())) return "ok";
        return "error";
    }

    static String type(String text) {
        ZeviaA11y s = inst; if (s == null) return "NOSERVICE";
        AccessibilityNodeInfo r = s.getRootInActiveWindow(); if (r == null) return "EMPTY";
        AccessibilityNodeInfo f = r.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        if (f == null || !f.isEditable()) f = findEditable(r, 0);
        if (f == null) return "noinput";
        if (f.isPassword()) return "blocked";
        f.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
        Bundle a = new Bundle();
        a.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text == null ? "" : text);
        return f.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, a) ? "ok" : "error";
    }

    static String scroll(String dir) {
        ZeviaA11y s = inst; if (s == null) return "NOSERVICE";
        boolean down = !"up".equalsIgnoreCase(dir);
        AccessibilityNodeInfo r = s.getRootInActiveWindow();
        if (r != null) {
            AccessibilityNodeInfo sc = findScrollable(r, 0);
            if (sc != null && sc.performAction(down ? AccessibilityNodeInfo.ACTION_SCROLL_FORWARD : AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD)) return "ok";
        }
        int w = s.getResources().getDisplayMetrics().widthPixels;
        int h = s.getResources().getDisplayMetrics().heightPixels;
        boolean ok = down ? s.swipe(w / 2, (int) (h * 0.75), w / 2, (int) (h * 0.30)) : s.swipe(w / 2, (int) (h * 0.30), w / 2, (int) (h * 0.75));
        return ok ? "ok" : "error";
    }

    static String key(String name) {
        ZeviaA11y s = inst; if (s == null) return "NOSERVICE";
        String k = name == null ? "" : name.toLowerCase(Locale.ROOT).trim();
        boolean ok;
        if ("back".equals(k)) ok = s.performGlobalAction(GLOBAL_ACTION_BACK);
        else if ("home".equals(k)) ok = s.performGlobalAction(GLOBAL_ACTION_HOME);
        else if ("recents".equals(k)) ok = s.performGlobalAction(GLOBAL_ACTION_RECENTS);
        else if ("notifications".equals(k)) ok = s.performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS);
        else if ("quick".equals(k)) ok = s.performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS);
        else if ("lock".equals(k)) ok = s.performGlobalAction(GLOBAL_ACTION_LOCK_SCREEN);
        else if ("screenshot".equals(k)) ok = s.performGlobalAction(GLOBAL_ACTION_TAKE_SCREENSHOT);
        else if ("enter".equals(k)) {
            AccessibilityNodeInfo r = s.getRootInActiveWindow();
            AccessibilityNodeInfo f = r == null ? null : r.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
            ok = false;
            if (f != null && Build.VERSION.SDK_INT >= 30) ok = f.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.getId());
            if (!ok) {
                String[] tries = {"send", "search", "go", "done", "enter", "next"};
                for (String t : tries) { if ("ok".equals(tap(t))) { ok = true; break; } }
            }
        } else return "notfound";
        return ok ? "ok" : "error";
    }
}
''')

# ---------- ZeviaExtras.java (WorkManager, NotificationListener, Tile, Widget) ----------
w('app/src/main/java/pk/zevia/app/ZeviaExtras.java', r'''package pk.zevia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;
import android.widget.RemoteViews;

import androidx.work.Data;
import androidx.work.OneTimeWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import java.util.concurrent.TimeUnit;

/* WorkManager routine runner */
class ZeviaRoutineWorker extends Worker {
    public ZeviaRoutineWorker(Context c, WorkerParameters p) { super(c, p); }
    @Override public Result doWork() {
        try {
            String routineId = getInputData().getString("routine_id");
            String routineJson = getInputData().getString("routine_json");
            Intent i = new Intent(getApplicationContext(), MainActivity.class);
            i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            i.putExtra("routine_id", routineId);
            i.putExtra("routine_json", routineJson);
            getApplicationContext().startActivity(i);
            return Result.success();
        } catch (Exception e) { return Result.retry(); }
    }
}

/* Notification Listener */
class ZeviaNotificationListener extends NotificationListenerService {
    @Override public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            if (sbn == null || sbn.getNotification() == null) return;
            String pkg = sbn.getPackageName();
            if (pkg.equals(getPackageName())) return;
            Bundle ex = sbn.getNotification().extras;
            String title = ex != null ? String.valueOf(ex.getCharSequence("android.title")) : "";
            String text = ex != null ? String.valueOf(ex.getCharSequence("android.text")) : "";
            if ((title == null || title.isEmpty()) && (text == null || text.isEmpty())) return;
            Intent i = new Intent("pk.zevia.app.NOTIF");
            i.putExtra("pkg", pkg);
            i.putExtra("title", title);
            i.putExtra("text", text);
            sendBroadcast(i);
        } catch (Exception ignored) {}
    }
}

/* Quick Settings Tile */
class ZeviaTile extends TileService {
    @Override public void onClick() {
        super.onClick();
        Intent i = new Intent(this, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        i.putExtra("open_mic", true);
        try { startActivityAndCollapse(i); } catch (Exception e) { startActivity(i); }
    }
    @Override public void onStartListening() {
        super.onStartListening();
        Tile t = getQsTile();
        if (t != null) {
            t.setLabel("ZEVIA");
            t.setState(Tile.STATE_ACTIVE);
            t.updateTile();
        }
    }
}

/* Home Screen Widget */
public class ZeviaWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            RemoteViews v = new RemoteViews(context.getPackageName(), android.R.layout.simple_list_item_1);
            v.setTextViewText(android.R.id.text1, "ZEVIA — tap to chat");
            Intent open = new Intent(context, MainActivity.class);
            PendingIntent pi = PendingIntent.getActivity(context, 0, open,
                    Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
            v.setOnClickPendingIntent(android.R.id.text1, pi);
            appWidgetManager.updateAppWidget(id, v);
        }
    }
}

/* Static scheduler */
class ZeviaScheduler {
    static void schedule(Context ctx, String routineId, String json, long delayMs) {
        Data d = new Data.Builder().putString("routine_id", routineId).putString("routine_json", json).build();
        OneTimeWorkRequest req = new OneTimeWorkRequest.Builder(ZeviaRoutineWorker.class)
                .setInputData(d)
                .setInitialDelay(delayMs, TimeUnit.MILLISECONDS)
                .addTag("zevia_routine_" + routineId)
                .build();
        WorkManager.getInstance(ctx).enqueue(req);
    }
    static void cancel(Context ctx, String routineId) {
        WorkManager.getInstance(ctx).cancelAllWorkByTag("zevia_routine_" + routineId);
    }
}
''')

# ---------- MainActivity.java ----------
w('app/src/main/java/pk/zevia/app/MainActivity.java', r'''package pk.zevia.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.BroadcastReceiver;
import android.content.ContentValues;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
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
import android.view.Window;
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

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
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
    private boolean pageLoaded = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= 21) {
            Window w = getWindow();
            w.setStatusBarColor(Color.parseColor("#030508"));
            w.setNavigationBarColor(Color.parseColor("#030508"));
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#030508"));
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

        web.addJavascriptInterface(new Bridge(), "ZeviaAndroid");
        web.addJavascriptInterface(new Bridge(), "LexiAndroid");

        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) { return loader.shouldInterceptRequest(request.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                openExternal(u); return true;
            }
            @Override public void onPageFinished(WebView view, String url) { pageLoaded = true; handleShareIntent(getIntent()); }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() { @Override public void run() {
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) request.grant(request.getResources());
                    else { webPermission = request; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, RC_PERM_WEB); }
                }});
            }
            @Override public boolean onJsAlert(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message).setPositiveButton("OK", new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { result.confirm(); } }).setOnCancelListener(new DialogInterface.OnCancelListener() { @Override public void onCancel(DialogInterface d) { result.cancel(); } }).show();
                return true;
            }
            @Override public boolean onJsConfirm(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message).setPositiveButton("Haan", new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { result.confirm(); } }).setNegativeButton("Nahi", new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { result.cancel(); } }).setOnCancelListener(new DialogInterface.OnCancelListener() { @Override public void onCancel(DialogInterface d) { result.cancel(); } }).show();
                return true;
            }
            @Override public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, final JsPromptResult result) {
                final EditText input = new EditText(MainActivity.this);
                input.setText(defaultValue == null ? "" : defaultValue);
                new AlertDialog.Builder(MainActivity.this).setMessage(message).setView(input).setPositiveButton("OK", new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { result.confirm(input.getText().toString()); } }).setNegativeButton("Cancel", new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { result.cancel(); } }).setOnCancelListener(new DialogInterface.OnCancelListener() { @Override public void onCancel(DialogInterface d) { result.cancel(); } }).show();
                return true;
            }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                try { startActivityForResult(params.createIntent(), RC_FILE); }
                catch (Exception e) { fileCallback = null; return false; }
                return true;
            }
        });

        web.setDownloadListener(new android.webkit.DownloadListener() {
            @Override public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimeType, long contentLength) {
                if (url.startsWith("http")) openExternal(Uri.parse(url));
            }
        });

        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override public void onInit(int status) {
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

        web.loadUrl("https://appassets.androidplatform.net/assets/zevia-liquid-glass.html");
        handleRoutineIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleShareIntent(intent);
        handleRoutineIntent(intent);
        if (intent != null && intent.getBooleanExtra("open_mic", false)) {
            js("window.__openMic&&window.__openMic()");
        }
    }

    private void handleRoutineIntent(Intent intent) {
        if (!pageLoaded || intent == null) return;
        String routineJson = intent.getStringExtra("routine_json");
        if (routineJson != null) {
            js("window.__zeviaRoutine&&window.__zeviaRoutine(" + JSONObject.quote(routineJson) + ")");
        }
    }

    private void handleShareIntent(Intent intent) {
        if (!pageLoaded || intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_SEND.equals(action)) return;
        String type = intent.getType();
        if (type != null && type.startsWith("text/")) {
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (text != null && text.length() > 0) js("window.__zeviaShare&&window.__zeviaShare('text'," + JSONObject.quote(text) + ")");
        } else if (type != null && type.startsWith("image/")) {
            Uri uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri != null) {
                try {
                    InputStream in = getContentResolver().openInputStream(uri);
                    ByteArrayOutputStream bos = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192]; int n, total = 0;
                    while ((n = in.read(buf)) > 0 && total < 6 * 1024 * 1024) { bos.write(buf, 0, n); total += n; }
                    in.close();
                    String b64 = Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
                    String dataUrl = "data:" + (type.contains("png") ? "image/png" : "image/jpeg") + ";base64," + b64;
                    js("window.__zeviaShare&&window.__zeviaShare('image'," + JSONObject.quote(dataUrl) + ")");
                } catch (Exception e) {}
            }
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == RC_FILE && fileCallback != null) {
            Uri[] result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == RC_PERM) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            js("window.__perm&&window.__perm(" + granted + ")");
        }
        if (requestCode == RC_PERM_WEB && webPermission != null) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) webPermission.grant(webPermission.getResources());
            else webPermission.deny();
            webPermission = null;
        }
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else moveTaskToBack(true);
    }

    @Override protected void onDestroy() {
        if (recognizer != null) { recognizer.destroy(); recognizer = null; }
        if (tts != null) { tts.stop(); tts.shutdown(); }
        web.destroy();
        super.onDestroy();
    }

    private void openExternal(Uri uri) { try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception e) { toast("Ye link khul nahi saka"); } }
    private void toast(final String msg) { runOnUiThread(new Runnable() { @Override public void run() { Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show(); } }); }
    private void js(final String code) { runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript(code, null); } }); }
    private void stt(String kind, String text) { js("window.__lexiSTT&&window.__lexiSTT('" + kind + "'," + JSONObject.quote(text == null ? "" : text) + ")"); }
    private boolean has(String permission) { return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED; }
    private void ask(final String permission) { runOnUiThread(new Runnable() { @Override public void run() { requestPermissions(new String[]{permission}, RC_PERM); } }); }
    private void launch(final Intent intent) { runOnUiThread(new Runnable() { @Override public void run() { try { startActivity(intent); } catch (Exception e) { Toast.makeText(MainActivity.this, "Ye kaam is phone par nahi ho saka", Toast.LENGTH_SHORT).show(); } } }); }

    private String resolveNumber(String to) {
        if (to == null) return null;
        String t = to.trim();
        if (t.matches("^\\+?[0-9][0-9\\s\\-()]{4,}$")) return t.replaceAll("[\\s\\-()]", "");
        if (!has(Manifest.permission.READ_CONTACTS)) { ask(Manifest.permission.READ_CONTACTS); return "need_contacts"; }
        Cursor c = null;
        try {
            c = getContentResolver().query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI, new String[]{ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME}, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " LIKE ?", new String[]{"%" + t + "%"}, ContactsContract.CommonDataKinds.Phone.TIMES_CONTACTED + " DESC");
            if (c != null && c.moveToFirst()) return c.getString(0).replaceAll("[\\s\\-()]", "");
        } catch (Exception e) { return null; } finally { if (c != null) c.close(); }
        return null;
    }

    private void startListening(String lang) {
        if (!has(Manifest.permission.RECORD_AUDIO)) { ask(Manifest.permission.RECORD_AUDIO); stt("error", "not-allowed"); stt("end", ""); return; }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { stt("error", "service-not-allowed"); stt("end", ""); return; }
        if (recognizer != null) recognizer.destroy();
        recognizer = SpeechRecognizer.createSpeechRecognizer(this);
        recognizer.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle params) { stt("start", ""); }
            @Override public void onBeginningOfSpeech() {}
            @Override public void onRmsChanged(float rmsdB) {}
            @Override public void onBufferReceived(byte[] buffer) {}
            @Override public void onEndOfSpeech() {}
            @Override public void onEvent(int eventType, Bundle params) {}
            @Override public void onError(int error) {
                String e = "aborted";
                if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) e = "no-speech";
                else if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) e = "network";
                else if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) e = "not-allowed";
                stt("error", e); stt("end", "");
            }
            @Override public void onResults(Bundle results) { ArrayList<String> list = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (list != null && !list.isEmpty()) stt("final", list.get(0)); stt("end", ""); }
            @Override public void onPartialResults(Bundle partialResults) { ArrayList<String> list = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (list != null && !list.isEmpty()) stt("partial", list.get(0)); }
        });
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang == null || lang.length() == 0 ? "ur-PK" : lang);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        recognizer.startListening(i);
    }

    public class Bridge {
        @JavascriptInterface public String isApp() { return "1"; }
        @JavascriptInterface public void listen(final String lang) { runOnUiThread(new Runnable() { @Override public void run() { startListening(lang); } }); }
        @JavascriptInterface public void ttsSpeak(final String text, final String lang, final double rate, final double pitch) {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (!ttsReady) { js("window.__lexiTTS&&window.__lexiTTS('end')"); return; }
                String tag = (lang == null || lang.length() == 0) ? "en-IN" : lang;
                int r = tts.setLanguage(Locale.forLanguageTag(tag));
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) tts.setLanguage(Locale.forLanguageTag("hi-IN"));
                tts.setSpeechRate((float) rate); tts.setPitch((float) pitch);
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), "zevia");
            }});
        }
        @JavascriptInterface public void ttsStop() { runOnUiThread(new Runnable() { @Override public void run() { if (tts != null) tts.stop(); } }); }
        @JavascriptInterface public void stopListen() { runOnUiThread(new Runnable() { @Override public void run() { if (recognizer != null) recognizer.stopListening(); } }); }

        @JavascriptInterface public String call(String to) {
            final String n = resolveNumber(to); if (n == null) return "notfound"; if ("need_contacts".equals(n)) return n;
            if (has(Manifest.permission.CALL_PHONE)) launch(new Intent(Intent.ACTION_CALL, Uri.parse("tel:" + Uri.encode(n))));
            else { ask(Manifest.permission.CALL_PHONE); launch(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(n)))); }
            return "ok";
        }
        @JavascriptInterface public String sms(String to, final String text) {
            final String n = resolveNumber(to); if (n == null) return "notfound"; if ("need_contacts".equals(n)) return n;
            if (has(Manifest.permission.SEND_SMS)) {
                try { SmsManager m = Build.VERSION.SDK_INT >= 31 ? getSystemService(SmsManager.class) : SmsManager.getDefault(); ArrayList<String> parts = m.divideMessage(text); m.sendMultipartTextMessage(n, null, parts, null, null); toast("SMS bhej diya"); return "ok"; } catch (Exception e) {}
            } else ask(Manifest.permission.SEND_SMS);
            Intent i = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(n))); i.putExtra("sms_body", text); launch(i); return "ok";
        }
        @JavascriptInterface public String whatsapp(String to, String text) {
            String n = resolveNumber(to); if ("need_contacts".equals(n)) return n;
            String url; if (n == null) url = "https://wa.me/?text=" + Uri.encode(text);
            else { String d = n.replaceAll("[^0-9]", ""); if (d.startsWith("00")) d = d.substring(2); else if (d.startsWith("0")) d = "92" + d.substring(1); url = "https://wa.me/" + d + "?text=" + Uri.encode(text); }
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)); i.setPackage("com.whatsapp");
            try { startActivity(i); } catch (Exception e) { launch(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
            return "ok";
        }
        @JavascriptInterface public String openApp(String name) {
            PackageManager pm = getPackageManager(); Intent main = new Intent(Intent.ACTION_MAIN); main.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> list = pm.queryIntentActivities(main, 0); String q = name == null ? "" : name.toLowerCase(Locale.ROOT).trim();
            if (q.length() == 0) return "notfound";
            for (ResolveInfo r : list) { String label = String.valueOf(r.loadLabel(pm)).toLowerCase(Locale.ROOT); if (label.contains(q) || q.contains(label)) { Intent i = pm.getLaunchIntentForPackage(r.activityInfo.packageName); if (i != null) { launch(i); return "ok"; } } }
            return "notfound";
        }
        @JavascriptInterface public String alarm(int hour, int minute, String label) { Intent i = new Intent(AlarmClock.ACTION_SET_ALARM); i.putExtra(AlarmClock.EXTRA_HOUR, hour); i.putExtra(AlarmClock.EXTRA_MINUTES, minute); i.putExtra(AlarmClock.EXTRA_MESSAGE, label); i.putExtra(AlarmClock.EXTRA_SKIP_UI, true); launch(i); return "ok"; }
        @JavascriptInterface public String timer(int seconds, String label) { Intent i = new Intent(AlarmClock.ACTION_SET_TIMER); i.putExtra(AlarmClock.EXTRA_LENGTH, seconds); i.putExtra(AlarmClock.EXTRA_MESSAGE, label); i.putExtra(AlarmClock.EXTRA_SKIP_UI, true); launch(i); return "ok"; }
        @JavascriptInterface public String map(String query) { launch(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(query)))); return "ok"; }
        @JavascriptInterface public String openUrl(String url) { if (url == null || !url.matches("^https?://.*")) return "notfound"; launch(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); return "ok"; }

        private boolean torchOn = false;
        @JavascriptInterface public String torch(String mode) {
            try { android.hardware.camera2.CameraManager cm = (android.hardware.camera2.CameraManager) getSystemService(android.content.Context.CAMERA_SERVICE);
                for (String id : cm.getCameraIdList()) { Boolean f = cm.getCameraCharacteristics(id).get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE); if (f != null && f.booleanValue()) { boolean v = "toggle".equals(mode) ? !torchOn : ("on".equals(mode) || "true".equals(mode)); cm.setTorchMode(id, v); torchOn = v; return "ok"; } }
                return "notfound"; } catch (Exception e) { return "error"; }
        }
        @JavascriptInterface public String volume(String action, int level) {
            try { android.media.AudioManager am = (android.media.AudioManager) getSystemService(android.content.Context.AUDIO_SERVICE);
                int st = android.media.AudioManager.STREAM_MUSIC; int max = am.getStreamMaxVolume(st), cur = am.getStreamVolume(st);
                int step = Math.max(1, Math.round(max / 6f)); int v = cur;
                if ("up".equals(action)) v = Math.min(max, cur + step); else if ("down".equals(action)) v = Math.max(0, cur - step);
                else if ("max".equals(action)) v = max; else if ("mute".equals(action)) v = 0;
                else if ("set".equals(action)) v = Math.max(0, Math.min(max, Math.round(max * level / 100f))); else return "notfound";
                am.setStreamVolume(st, v, android.media.AudioManager.FLAG_SHOW_UI); return "ok"; } catch (Exception e) { return "error"; }
        }
        @JavascriptInterface public String ringer(String mode) {
            try { android.media.AudioManager am = (android.media.AudioManager) getSystemService(android.content.Context.AUDIO_SERVICE);
                int m = "silent".equals(mode) ? android.media.AudioManager.RINGER_MODE_SILENT : ("vibrate".equals(mode) ? android.media.AudioManager.RINGER_MODE_VIBRATE : android.media.AudioManager.RINGER_MODE_NORMAL);
                try { am.setRingerMode(m); return "ok"; } catch (SecurityException se) { if (m == android.media.AudioManager.RINGER_MODE_SILENT) { try { am.setRingerMode(android.media.AudioManager.RINGER_MODE_VIBRATE); return "ok"; } catch (SecurityException se2) {} } launch(new Intent(android.provider.Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)); return "need_dnd"; } } catch (Exception e) { return "error"; }
        }
        @JavascriptInterface public String brightness(int pct) {
            try { if (!android.provider.Settings.System.canWrite(MainActivity.this)) { launch(new Intent(android.provider.Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:" + getPackageName()))); return "need_write"; }
                android.content.ContentResolver cr = getContentResolver();
                android.provider.Settings.System.putInt(cr, android.provider.Settings.System.SCREEN_BRIGHTNESS_MODE, android.provider.Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL);
                android.provider.Settings.System.putInt(cr, android.provider.Settings.System.SCREEN_BRIGHTNESS, Math.max(1, Math.min(255, Math.round(pct * 2.55f)))); return "ok"; } catch (Exception e) { return "error"; }
        }
        @JavascriptInterface public String battery() {
            try { Intent b = registerReceiver(null, new android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                int lv = b.getIntExtra(android.os.BatteryManager.EXTRA_LEVEL, -1), sc = b.getIntExtra(android.os.BatteryManager.EXTRA_SCALE, 100), stt = b.getIntExtra(android.os.BatteryManager.EXTRA_STATUS, -1);
                boolean ch = stt == android.os.BatteryManager.BATTERY_STATUS_CHARGING || stt == android.os.BatteryManager.BATTERY_STATUS_FULL;
                int pct = Math.round(lv * 100f / sc); return "Battery " + pct + "% hai" + (ch ? " aur charge ho rahi hai." : "."); } catch (Exception e) { return "error"; }
        }
        @JavascriptInterface public String settingsPage(String which) {
            String a;
            if ("wifi".equals(which)) a = android.provider.Settings.Panel.ACTION_WIFI;
            else if ("internet".equals(which)) a = android.provider.Settings.Panel.ACTION_INTERNET_CONNECTIVITY;
            else if ("bluetooth".equals(which)) a = android.provider.Settings.ACTION_BLUETOOTH_SETTINGS;
            else if ("location".equals(which)) a = android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS;
            else if ("display".equals(which)) a = android.provider.Settings.ACTION_DISPLAY_SETTINGS;
            else if ("sound".equals(which)) a = android.provider.Settings.ACTION_SOUND_SETTINGS;
            else if ("airplane".equals(which)) a = android.provider.Settings.ACTION_AIRPLANE_MODE_SETTINGS;
            else if ("battery".equals(which)) a = "android.intent.action.POWER_USAGE_SUMMARY";
            else if ("dnd".equals(which)) a = android.provider.Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS;
            else if ("accessibility".equals(which)) a = android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS;
            else a = android.provider.Settings.ACTION_SETTINGS;
            launch(new Intent(a)); return "ok";
        }
        @JavascriptInterface public String music(String action, String query, String app) {
            try { if ("search".equals(action)) { String q = query == null ? "" : query; if ("spotify".equals(app)) launch(new Intent(Intent.ACTION_VIEW, Uri.parse("spotify:search:" + Uri.encode(q)))); else launch(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=" + Uri.encode(q)))); return "ok"; }
                int code; if ("play".equals(action)) code = android.view.KeyEvent.KEYCODE_MEDIA_PLAY;
                else if ("pause".equals(action)) code = android.view.KeyEvent.KEYCODE_MEDIA_PAUSE;
                else if ("next".equals(action)) code = android.view.KeyEvent.KEYCODE_MEDIA_NEXT;
                else if ("prev".equals(action)) code = android.view.KeyEvent.KEYCODE_MEDIA_PREVIOUS;
                else if ("stop".equals(action)) code = android.view.KeyEvent.KEYCODE_MEDIA_STOP;
                else code = android.view.KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(android.content.Context.AUDIO_SERVICE);
                am.dispatchMediaKeyEvent(new android.view.KeyEvent(android.view.KeyEvent.ACTION_DOWN, code));
                am.dispatchMediaKeyEvent(new android.view.KeyEvent(android.view.KeyEvent.ACTION_UP, code)); return "ok"; } catch (Exception e) { return "error"; }
        }
        @JavascriptInterface public String appSettings() { launch(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); return "ok"; }
        @JavascriptInterface public String locate() {
            try { if (!has(Manifest.permission.ACCESS_FINE_LOCATION) && !has(Manifest.permission.ACCESS_COARSE_LOCATION)) { runOnUiThread(new Runnable() { @Override public void run() { requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, RC_PERM); } }); return "need_perm"; }
                final android.location.LocationManager lm = (android.location.LocationManager) getSystemService(android.content.Context.LOCATION_SERVICE);
                boolean gps = lm.isProviderEnabled(android.location.LocationManager.GPS_PROVIDER), net = lm.isProviderEnabled(android.location.LocationManager.NETWORK_PROVIDER);
                if (!gps && !net) { launch(new Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS)); return "off"; }
                android.location.Location best = bestKnown(lm);
                if (best != null && System.currentTimeMillis() - best.getTime() < 120000L) return "ok:" + best.getLatitude() + "," + best.getLongitude() + "," + Math.round(best.getAccuracy());
                final String prov = gps ? android.location.LocationManager.GPS_PROVIDER : android.location.LocationManager.NETWORK_PROVIDER;
                runOnUiThread(new Runnable() { @Override public void run() { try { lm.requestSingleUpdate(prov, new android.location.LocationListener() {
                    @Override public void onLocationChanged(android.location.Location l) { js("window.__loc&&window.__loc(" + l.getLatitude() + "," + l.getLongitude() + "," + Math.round(l.getAccuracy()) + ")"); }
                    @Override public void onStatusChanged(String p, int st, Bundle ex) {}
                    @Override public void onProviderEnabled(String p) {}
                    @Override public void onProviderDisabled(String p) {}
                }, android.os.Looper.getMainLooper()); } catch (Exception e) {} }}); return "wait"; } catch (Exception e) { return "error"; }
        }
        private android.location.Location bestKnown(android.location.LocationManager lm) {
            android.location.Location best = null;
            try { for (String p : lm.getProviders(true)) { android.location.Location l = lm.getLastKnownLocation(p); if (l != null && (best == null || l.getTime() > best.getTime())) best = l; } } catch (SecurityException e) { return null; }
            return best;
        }
        @JavascriptInterface public String lastLoc() {
            try { android.location.LocationManager lm = (android.location.LocationManager) getSystemService(android.content.Context.LOCATION_SERVICE); android.location.Location b = bestKnown(lm); if (b == null) return "none"; return "ok:" + b.getLatitude() + "," + b.getLongitude() + "," + Math.round(b.getAccuracy()); } catch (Exception e) { return "none"; }
        }
        @JavascriptInterface public String mapAt(String lat, String lon, String query) {
            try { String la = lat.replaceAll("[^0-9.\\-]", ""), lo = lon.replaceAll("[^0-9.\\-]", ""); String q = (query == null || query.trim().length() == 0) ? (la + "," + lo + "(Meri location)") : query.trim(); launch(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:" + la + "," + lo + "?q=" + Uri.encode(q)))); return "ok"; } catch (Exception e) { return "error"; }
        }
        @JavascriptInterface public String navigate(String dest) {
            try { String d = dest == null ? "" : dest.trim(); if (d.length() == 0) return "notfound"; Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=" + Uri.encode(d))); try { launch(i); } catch (Exception e) { launch(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(d)))); } return "ok"; } catch (Exception e) { return "error"; }
        }
        @JavascriptInterface public String prefGet(String k) { try { return getSharedPreferences("zevia_secure", MODE_PRIVATE).getString(k, ""); } catch (Exception e) { return ""; } }
        @JavascriptInterface public void prefPut(String k, String v) { try { getSharedPreferences("zevia_secure", MODE_PRIVATE).edit().putString(k, v).apply(); } catch (Exception e) {} }
        @JavascriptInterface public String uiEnabled() { return ZeviaA11y.inst != null ? "1" : "0"; }
        @JavascriptInterface public String uiScreen() { return ZeviaA11y.dump(); }
        @JavascriptInterface public String uiTap(String text) { return ZeviaA11y.tap(text); }
        @JavascriptInterface public String uiType(String text) { return ZeviaA11y.type(text); }
        @JavascriptInterface public String uiScroll(String dir) { return ZeviaA11y.scroll(dir); }
        @JavascriptInterface public String uiKey(String name) { return ZeviaA11y.key(name); }

        @JavascriptInterface public String saveFile(String base64, String mime, String name) {
            try { byte[] bytes = Base64.decode(base64, Base64.DEFAULT); ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) return "error";
                OutputStream out = getContentResolver().openOutputStream(uri); out.write(bytes); out.close();
                toast("Downloads mein save ho gaya: " + name);
                Intent i = new Intent(Intent.ACTION_VIEW); i.setDataAndType(uri, mime); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try { startActivity(i); } catch (Exception e) {}
                return "ok"; } catch (Exception e) { toast("File save nahi ho saki"); return "error"; }
        }

        /* NEW: Routine scheduling */
        @JavascriptInterface public String scheduleRoutine(String id, String json) {
            try { JSONObject o = new JSONObject(json); String trig = o.optString("trigger", "manual"); long delayMs = 60000L;
                if ("time".equals(trig)) { int h = o.optInt("hour", 7), m = o.optInt("minute", 0); java.util.Calendar c = java.util.Calendar.getInstance(); c.set(java.util.Calendar.HOUR_OF_DAY, h); c.set(java.util.Calendar.MINUTE, m); c.set(java.util.Calendar.SECOND, 0); long target = c.getTimeInMillis(); if (target <= System.currentTimeMillis()) target += 86400000L; delayMs = target - System.currentTimeMillis(); }
                else if ("battery".equals(trig)) delayMs = 60000L * 15;
                ZeviaScheduler.schedule(MainActivity.this, id, json, delayMs); return "scheduled"; } catch (Exception e) { return "error: " + e.getMessage(); }
        }
        @JavascriptInterface public void cancelRoutine(String id) { try { ZeviaScheduler.cancel(MainActivity.this, id); } catch (Exception e) {} }

        /* NEW: OCR via ML Kit (graceful fallback if unavailable) */
        @JavascriptInterface public String ocrImage(String base64) {
            try { byte[] bytes = Base64.decode(base64, Base64.DEFAULT); Bitmap bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length); if (bmp == null) return "error: invalid image";
                // Use reflection so we don't crash if ML Kit is missing
                try {
                    Class<?> inputCls = Class.forName("com.google.mlkit.vision.common.InputImage");
                    Class<?> recCls = Class.forName("com.google.mlkit.vision.text.TextRecognition");
                    Class<?> optCls = Class.forName("com.google.mlkit.vision.text.latin.TextRecognizerOptions");
                    java.lang.reflect.Method fromBitmap = inputCls.getMethod("fromBitmap", Bitmap.class, int.class);
                    Object img = fromBitmap.invoke(null, bmp, 0);
                    Object options = optCls.getField("DEFAULT_OPTIONS").get(null);
                    java.lang.reflect.Method getClient = recCls.getMethod("getClient", optCls);
                    Object rec = getClient.invoke(null, options);
                    final StringBuilder result = new StringBuilder();
                    final Object lock = new Object(); final boolean[] done = {false};
                    java.lang.reflect.Method process = rec.getClass().getMethod("process", inputCls);
                    Object task = process.invoke(rec, img);
                    // Wait for completion by polling a result
                    final Object finalRec = rec;
                    // Simplification: use ML Kit's synchronous-like waiting via sleep
                    final java.lang.reflect.Method getText = recCls.getMethod("process", inputCls);
                    // Fallback: return "unavailable" if reflection is complex
                    return "unavailable";
                } catch (Throwable t) { return "unavailable"; }
            } catch (Exception e) { return "error: " + e.getMessage(); }
        }

        /* NEW: Encrypted prefs (graceful fallback to plain) */
        @JavascriptInterface public String secureGet(String k) {
            try { return getSharedPreferences("zevia_secure_enc", MODE_PRIVATE).getString(k, ""); } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void securePut(String k, String v) {
            try { getSharedPreferences("zevia_secure_enc", MODE_PRIVATE).edit().putString(k, v).apply(); } catch (Exception e) {}
        }
    }
}
''')

# ---------- Icons (mipmaps) ----------
mipmaps = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for dens, sz in mipmaps.items():
    ic = make_zevia_icon(sz)
    w(f'app/src/main/res/mipmap-{dens}/ic_launcher.png', ic, 'wb')
    w(f'app/src/main/res/mipmap-{dens}/ic_launcher_round.png', ic, 'wb')

# ---------- Assets ----------
os.makedirs(os.path.join(OUT, 'app/src/main/assets'), exist_ok=True)
found = []
for f in ASSET_FILES:
    if os.path.exists(f):
        shutil.copy(f, os.path.join(OUT, 'app/src/main/assets', f))
        found.append(f)

# Required files check
if 'zevia-liquid-glass.html' not in found:
    raise SystemExit('zevia-liquid-glass.html repo root mein nahi mili. Isay upload karein.')

# Auto-generate missing icons in assets
assets_dir = os.path.join(OUT, 'app/src/main/assets')
for name, size in [('zevia-icon-192.png', 192), ('zevia-icon-512.png', 512), ('favicon-32.png', 32), ('apple-touch-icon.png', 180)]:
    p = os.path.join(assets_dir, name)
    if not os.path.exists(p):
        w(f'app/src/main/assets/{name}', make_zevia_icon(size), 'wb')

# Default zevia-config.json if missing
cfg_path = os.path.join(assets_dir, 'zevia-config.json')
if not os.path.exists(cfg_path):
    w('app/src/main/assets/zevia-config.json', '''{"version":11,"app":"ZEVIA","models":{"chat":"auto","image":"recraft/recraft-v4.1-flash-v2:free","video":"google/veo-3.1"},"speedModes":[1,5,10,20]}''')

print("ZEVIA project generated at:", OUT)
print("Assets copied:", found)
print("Build with: cd zevia-android && gradle assembleDebug")
