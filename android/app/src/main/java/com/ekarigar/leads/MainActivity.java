package com.ekarigar.leads;

import android.os.Bundle;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Create notification channel for Android 8+
        createNotificationChannel();
          // register plugin if needed
        registerPlugin(StopSoundPlugin.class);

        // for dev: recreate channel to ensure new sound applied
        NotificationHelper.recreateMessageChannel(this);
        // in production use createMessageChannel(this);

        NotificationHelper.createMessageChannel(this);
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            CharSequence name = "Lead Notifications";
            String description = "Notifications for new sales leads";
            int importance = NotificationManager.IMPORTANCE_HIGH;
            NotificationChannel channel = new NotificationChannel(
                "lead_notifications", 
                name, 
                importance
            );
            channel.setDescription(description);
            channel.enableVibration(true);
            channel.enableLights(true);

            NotificationManager notificationManager = 
                getSystemService(NotificationManager.class);
            notificationManager.createNotificationChannel(channel);
        }
    }
}