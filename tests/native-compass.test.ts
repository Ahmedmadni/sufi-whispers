import { expect, test } from "bun:test";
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
