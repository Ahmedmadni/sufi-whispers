import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { usableHeading } from "../src/lib/native-compass";
import { registerCompassActivity } from "../scripts/android-compass.mjs";
test("accept only fresh level calibrated true-north readings", () => {
  expect(usableHeading({fresh:true, level:true, accuracy:3, heading:243})).toBe(243);
  for (const reading of [
    {fresh:false,level:true,accuracy:3,heading:243},
    {fresh:true,level:false,accuracy:3,heading:243},
    {fresh:true,level:true,accuracy:1,heading:243},
    {fresh:true,level:true,accuracy:3,heading:NaN},
    {fresh:true,level:true,accuracy:3,heading:360},
  ]) expect(usableHeading(reading)).toBeNull();
});
test("register local Capacitor plugin before bridge creation exactly once", () => {
  const source = "public class MainActivity extends BridgeActivity {}";
  const patched = registerCompassActivity(source);
  expect(patched.indexOf("registerPlugin(")).toBeLessThan(patched.indexOf("super.onCreate"));
  expect(registerCompassActivity(patched)).toBe(patched);
  expect(() => registerCompassActivity("unexpected")).toThrow();
});

test("native compass rejects stale or previous-session sensor events and reuses matrix buffers", () => {
 const source=readFileSync("scripts/native/android/RihabCompassPlugin.java","utf8");
 expect(source).toContain("event.sensor != activeSensor");
 expect(source).toContain("event.timestamp < registeredAt || event.timestamp <= sampledAt");
 expect(source).toContain("age < 0 || age >= MAX_SAMPLE_AGE_NS");
 expect(source).toContain("sampledAt = event.timestamp");
 expect(source).toContain("SystemClock.elapsedRealtimeNanos() - sampledAt");
 expect(source).toContain("activeSensor = null");
 expect(source).toContain("registeredAt = 0");
 expect(source.slice(source.indexOf("void onSensorChanged"))).not.toContain("new float[");
});
test("native compass attempts geomagnetic fallback if the preferred absolute sensor cannot register", () => {
 const source=readFileSync("scripts/native/android/RihabCompassPlugin.java","utf8");
 const register=source.slice(source.indexOf("private boolean register()"),source.indexOf("private void unregister()"));
 expect(register).toContain("Sensor.TYPE_ROTATION_VECTOR, Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR");
 expect(register).toContain("if (manager.registerListener");
 expect(register).not.toContain("TYPE_GAME_ROTATION_VECTOR");
});

test("compass stops on page hiding and rejects late permission responses",()=>{
 const source=readFileSync("src/routes/visit-tools.tsx","utf8");
 expect(source).toContain('document.addEventListener("visibilitychange", visibilityChanged)');
 expect(source).toContain('document.removeEventListener("visibilitychange", visibilityChanged)');
 expect(source).toContain("request !== sensorRequest.current || document.hidden");
 expect(source).toContain("cancelled || !plugin || document.hidden");
 expect(source).toContain("setSensorEnabled(false)");
});
