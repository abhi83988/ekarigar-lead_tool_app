package com.ekarigar.leads;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import androidx.core.app.NotificationCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

public class MyFirebaseMessagingService extends FirebaseMessagingService {

    @Override
    public void onMessageReceived(RemoteMessage remoteMessage) {
        super.onMessageReceived(remoteMessage);

        String title = (remoteMessage.getNotification() != null && remoteMessage.getNotification().getTitle() != null)
                ? remoteMessage.getNotification().getTitle()
                : remoteMessage.getData().getOrDefault("title", "New message");

        String body = (remoteMessage.getNotification() != null && remoteMessage.getNotification().getBody() != null)
                ? remoteMessage.getNotification().getBody()
                : remoteMessage.getData().getOrDefault("body", "");

        // ✅ ensure channel exists (only 1 argument)
        NotificationHelper.createMessageChannel(this);

        Intent openIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        if (openIntent != null) {
            openIntent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
        }
        PendingIntent pendingOpen = PendingIntent.getActivity(this, 0, openIntent, PendingIntent.FLAG_IMMUTABLE);

        // ✅ build notification using correct channel ID
        NotificationCompat.Builder builder =
                new NotificationCompat.Builder(this, NotificationHelper.MESSAGES_CHANNEL)
                        .setSmallIcon(R.mipmap.ic_launcher) // app launcher icon
                        .setContentTitle(title)
                        .setContentText(body)
                        .setAutoCancel(true)
                        .setContentIntent(pendingOpen)
                        .setPriority(NotificationCompat.PRIORITY_HIGH)
                        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC) // show on lock screen
                        .setCategory(NotificationCompat.CATEGORY_MESSAGE);

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify((int) (System.currentTimeMillis() % 10000), builder.build());
        }

        // ✅ if chat message → start foreground sound service
        boolean isChat = "chat".equals(remoteMessage.getData().get("type")) ||
                remoteMessage.getData().get("conversationId") != null;

        if (isChat) {
            Intent svcIntent = new Intent(this, LoopingSoundService.class);
            svcIntent.putExtra("action", "start");
            startForegroundService(svcIntent);
        }
    }
}
