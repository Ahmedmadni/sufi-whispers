package com.rihabalkhaliliyya.app;

import android.content.Context;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.SystemClock;
import android.view.Surface;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Screen-relative true-north azimuth; runs only while the compass is active. */
@CapacitorPlugin(name = "RihabCompass")
public class RihabCompassPlugin extends Plugin implements SensorEventListener {
    private SensorManager manager;
    private String session;
    private float declination;
    private float heading;
    private int accuracy = SensorManager.SENSOR_STATUS_UNRELIABLE;
    private boolean level;
    private long sampledAt;
    private boolean paused;
    private boolean listening;

    @Override public void load() {
        manager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
    }

    @PluginMethod public void start(PluginCall call) {
        String id = call.getString("session");
        Double lat = call.getDouble("latitude"), lon = call.getDouble("longitude");
        if (id == null || id.isEmpty() || lat == null || lon == null ||
            !Double.isFinite(lat) || !Double.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
            call.reject("Invalid compass arguments"); return;
        }
        getActivity().runOnUiThread(() -> {
            unregister();
            session = id;
            declination = new GeomagneticField(lat.floatValue(), lon.floatValue(), 0f,
                System.currentTimeMillis()).getDeclination();
            if (paused || !register()) {
                session = null;
                call.reject("Absolute rotation sensor unavailable"); return;
            }
            call.resolve();
        });
    }

    @PluginMethod public void read(PluginCall call) {
        String id = call.getString("session");
        getActivity().runOnUiThread(() -> {
            JSObject result = new JSObject();
            boolean fresh = id != null && id.equals(session) && listening &&
                sampledAt > 0 && SystemClock.elapsedRealtime() - sampledAt < 2000;
            result.put("fresh", fresh);
            if (fresh) {
                result.put("heading", heading);
                result.put("accuracy", accuracy);
                result.put("level", level);
            }
            call.resolve(result);
        });
    }

    @PluginMethod public void stop(PluginCall call) {
        String id = call.getString("session");
        getActivity().runOnUiThread(() -> {
            if (id != null && id.equals(session)) {
                session = null;
                unregister();
            }
            call.resolve();
        });
    }

    private boolean register() {
        if (manager == null) return false;
        Sensor sensor = manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (sensor == null) sensor = manager.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
        if (sensor == null) return false;
        listening = manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
        return listening;
    }

    private void unregister() {
        if (manager != null) manager.unregisterListener(this);
        listening = false;
        sampledAt = 0;
        accuracy = SensorManager.SENSOR_STATUS_UNRELIABLE;
    }

    @Override protected void handleOnPause() { paused = true; unregister(); }
    @Override protected void handleOnResume() {
        paused = false;
        if (session != null && !listening) register();
    }
    @Override protected void handleOnDestroy() { session = null; unregister(); }

    @Override public void onAccuracyChanged(Sensor sensor, int value) { accuracy = value; }

    @Override public void onSensorChanged(SensorEvent event) {
        if (!listening) return;
        float[] matrix = new float[9], adjusted = new float[9], orientation = new float[3];
        SensorManager.getRotationMatrixFromVector(matrix, event.values);
        int rotation = getActivity().getWindowManager().getDefaultDisplay().getRotation();
        int x = SensorManager.AXIS_X, y = SensorManager.AXIS_Y;
        if (rotation == Surface.ROTATION_90) { x = SensorManager.AXIS_Y; y = SensorManager.AXIS_MINUS_X; }
        else if (rotation == Surface.ROTATION_180) { x = SensorManager.AXIS_MINUS_X; y = SensorManager.AXIS_MINUS_Y; }
        else if (rotation == Surface.ROTATION_270) { x = SensorManager.AXIS_MINUS_Y; y = SensorManager.AXIS_X; }
        if (!SensorManager.remapCoordinateSystem(matrix, x, y, adjusted)) return;
        SensorManager.getOrientation(adjusted, orientation);
        double azimuth = Math.toDegrees(orientation[0]) + declination;
        if (!Double.isFinite(azimuth)) return;
        heading = (float) ((azimuth % 360 + 360) % 360);
        level = Math.abs(Math.toDegrees(orientation[1])) <= 25 && Math.abs(Math.toDegrees(orientation[2])) <= 25;
        accuracy = event.accuracy;
        sampledAt = SystemClock.elapsedRealtime();
    }
}
