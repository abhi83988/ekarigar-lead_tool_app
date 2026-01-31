package com.ekarigar.leads;

import android.content.Intent;
import android.content.Context;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;                 // correct import for @PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin;   // correct import for @CapacitorPlugin

@CapacitorPlugin(name = "StopSound")
public class StopSoundPlugin extends Plugin {

    @PluginMethod()
    public void stopLooping(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.reject("Context is null");
            return;
        }

        Intent intent = new Intent(ctx, LoopingSoundService.class);
        intent.putExtra("action", "stop");

        try {
            ctx.startService(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to send stop intent: " + e.getMessage());
        }
    }
}
