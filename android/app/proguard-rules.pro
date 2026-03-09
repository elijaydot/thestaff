# THE STAFF - ProGuard Rules for Capacitor App

# ======================================================
# Capacitor Core - REQUIRED for native plugins
# ======================================================
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.annotation.CapacitorMethod *;
}
-keep class com.thestaffjournal.app.MainActivity { *; }

# ======================================================
# WebView JavaScript Interface
# ======================================================
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# ======================================================
# Preserve stack traces for debugging
# ======================================================
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# ======================================================
# AndroidX & Google Services
# ======================================================
-keep class androidx.** { *; }
-keep interface androidx.** { *; }
-dontwarn androidx.**

# ======================================================
# Supabase / Kotlin Serialization (for API calls)
# ======================================================
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keep class kotlinx.serialization.** { *; }
-keep @kotlinx.serialization.Serializable class **

# ======================================================
# Preserve generic signatures for reflection
# ======================================================
-keepattributes Signature, Exception, *Annotation*

# ======================================================
# Keep native methods
# ======================================================
-keepclasseswithmembernames,includedescriptorclasses class * {
    native <methods>;
}

# ======================================================
# Push Notifications (FCM)
# ======================================================
-keep class com.google.firebase.** { *; }
-dontwarn com.google.firebase.**

# ======================================================
# Camera & File Handling
# ======================================================
-keep class androidx.core.content.FileProvider { *; }

# ======================================================
# Prevent obfuscation of enum values (used in JS bridge)
# ======================================================
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}
