import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export function registerCompassActivity(source) {
  if (source.includes("registerPlugin(RihabCompassPlugin.class);")) return source;
  const registration = "        registerPlugin(RihabCompassPlugin.class);";
  if (/super\.onCreate\(savedInstanceState\);/.test(source)) {
    return source.replace(/super\.onCreate\(savedInstanceState\);/, registration.trim() + "\n        super.onCreate(savedInstanceState);");
  }
  const marker = /class MainActivity extends BridgeActivity\s*\{/;
  if (!marker.test(source)) throw new Error("Unexpected MainActivity; native compass registration required");
  return source.replace(marker, match => match + "\n    @Override public void onCreate(android.os.Bundle savedInstanceState) {\n" + registration + "\n        super.onCreate(savedInstanceState);\n    }\n");
}
export function installAndroidCompass() {
  const directory = resolve("android/app/src/main/java/com/rihabalkhaliliyya/app");
  const activity = resolve(directory, "MainActivity.java");
  const source = readFileSync(activity, "utf8");
  if (!source.includes("package com.rihabalkhaliliyya.app;")) throw new Error("Unexpected Android application package");
  copyFileSync(resolve("scripts/native/android/RihabCompassPlugin.java"), resolve(directory, "RihabCompassPlugin.java"));
  writeFileSync(activity, registerCompassActivity(source));
}
