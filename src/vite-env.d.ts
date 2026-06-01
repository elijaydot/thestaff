/// <reference types="vite/client" />

interface ImportMetaEnv {
	readonly VITE_YV_APP_KEY?: string;
	readonly VITE_GOOGLE_WEB_CLIENT_ID?: string;
	readonly VITE_GOOGLE_IOS_CLIENT_ID?: string;
	readonly VITE_GOOGLE_ANDROID_CLIENT_ID?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
