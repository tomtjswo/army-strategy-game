// 시험용 가짜 게임. 배포하지 않는다.
plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "kr.mockgame"
    compileSdk = 34
    defaultConfig { applicationId = "kr.mockgame"; minSdk = 26; targetSdk = 34; versionCode = 1; versionName = "1" }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
