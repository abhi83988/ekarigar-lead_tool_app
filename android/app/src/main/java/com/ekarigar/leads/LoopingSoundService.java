package com.ekarigar.leads;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.media.MediaPlayer;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import android.app.PendingIntent;

public class LoopingSoundService extends Service {

    private MediaPlayer mediaPlayer;
    private static final String CHANNEL_ID = "looping_sound_service_channel";
    private static final int NOTIF_ID = 9999;

    @Override
    public void onCreate() {
        super.onCreate();
        createServiceChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getStringExtra("action") : null;
        if ("start".equals(action)) {
            startForeground(NOTIF_ID, buildNotification());
            startLoopingAudio();
        } else if ("stop".equals(action)) {
            stopLoopingAudio();
            stopForeground(true);
            stopSelf();
        }
        return START_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        stopLoopingAudio();
        super.onDestroy();
    }

    private void startLoopingAudio() {
        if (mediaPlayer == null) {
            try {
                mediaPlayer = MediaPlayer.create(this, getResources().getIdentifier("custom_sound", "raw", getPackageName()));
                if (mediaPlayer != null) {
                    mediaPlayer.setLooping(true);
                    mediaPlayer.start();
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
        } else if (!mediaPlayer.isPlaying()) {
            mediaPlayer.start();
        }
    }

    private void stopLoopingAudio() {
        try {
            if (mediaPlayer != null) {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
                mediaPlayer.release();
                mediaPlayer = null;
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private Notification buildNotification() {
        Intent openIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent openPending = PendingIntent.getActivity(this, 0, openIntent, PendingIntent.FLAG_IMMUTABLE);

        Intent stopIntent = new Intent(this, LoopingSoundService.class);
        stopIntent.putExtra("action", "stop");
        PendingIntent stopPending = PendingIntent.getService(this, 0, stopIntent, PendingIntent.FLAG_IMMUTABLE);

      return new NotificationCompat.Builder(this, CHANNEL_ID)
        .setContentTitle("New message")
        .setContentText("Tap to open app or stop sound")
        .setSmallIcon(R.mipmap.ic_launcher)  // ✅ Works everywhere
        .setContentIntent(openPending)
        .addAction(0, "Stop Sound", stopPending)
        .setOngoing(true)
        .build();


    }

    private void createServiceChannel() {
        NotificationManager nm = (NotificationManager) getSystemService(NotificationManager.class);
        if (nm != null && nm.getNotificationChannel(CHANNEL_ID) == null) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Looping Sound Service", NotificationManager.IMPORTANCE_LOW);
            nm.createNotificationChannel(channel);
        }
    }
}
