package com.rihabalkhaliliyya.app;

import android.content.Context;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaPlayer;
import android.net.Uri;
import android.system.Os;
import java.io.*;

/** Private, user-imported audio. No downloads, shared storage permissions or automatic attribution. */
final class RihabRadioAdhan {
 static final String[] IDS={"radio_refaat","radio_ismail","radio_minshawi"};
 static final long MAX_BYTES=8L*1024*1024;
 static boolean known(String id){for(String candidate:IDS)if(candidate.equals(id))return true;return false;}
 private static File directory(Context c){return new File(c.getNoBackupFilesDir(),"radio-adhan");}
 static File file(Context c,String id){
  if(!known(id))throw new IllegalArgumentException("Unknown radio slot");
  return new File(directory(c),id+".audio");
 }
 static boolean available(Context c,String id){return known(id)&&file(c,id).isFile()&&file(c,id).length()>0;}
 static boolean editable(Context c,String id){
  return known(id)&&!RihabAdhanAlarms.usesVoice(c,id)&&!"playing".equals(RihabAdhanService.state)&&!"starting".equals(RihabAdhanService.state);
 }
 static File stage(Context c,Uri uri)throws Exception{
  if(uri==null||!"content".equals(uri.getScheme()))throw new IllegalArgumentException("Expected selected document");
  File dir=directory(c);if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException("Cannot create private audio directory");
  File tmp=File.createTempFile("radio-import-",".tmp",dir);
  try{
   try(InputStream in=c.getContentResolver().openInputStream(uri);FileOutputStream out=new FileOutputStream(tmp)){
    if(in==null)throw new IOException("Missing audio");
    byte[] buffer=new byte[16384];long total=0;int n;
    while((n=in.read(buffer))!=-1){total+=n;if(total>MAX_BYTES)throw new IOException("Audio exceeds 8 MiB");out.write(buffer,0,n);}
    if(total==0)throw new IOException("Empty audio");
    out.getFD().sync();
   }
   MediaExtractor extractor=new MediaExtractor();
   try(FileInputStream in=new FileInputStream(tmp)){
    extractor.setDataSource(in.getFD());
    if(extractor.getTrackCount()!=1)throw new IOException("Only one audio track is accepted");
    MediaFormat track=extractor.getTrackFormat(0);String mime=track.getString(MediaFormat.KEY_MIME);
    if(mime==null||!mime.startsWith("audio/")||!track.containsKey(MediaFormat.KEY_DURATION))throw new IOException("Not a supported audio recording");
    long duration=track.getLong(MediaFormat.KEY_DURATION);
    if(duration<20_000_000L||duration>600_000_000L)throw new IOException("Recording duration must be 20 seconds to 10 minutes");
   }finally{extractor.release();}
   // A parseable header alone does not prove Android can open the recording.
   // Validate the playback path without starting audio, on the import worker.
   MediaPlayer probe=new MediaPlayer();
   try(FileInputStream in=new FileInputStream(tmp)){
    probe.setDataSource(in.getFD());
    probe.prepare();
    int duration=probe.getDuration();
    if(duration<20_000||duration>600_000)throw new IOException("Unsupported playback duration");
   }finally{probe.release();}
   return tmp;
  }catch(Exception e){tmp.delete();throw e;}
 }
 static void install(Context c,String id,File tmp)throws Exception{
  if(!editable(c,id))throw new IllegalStateException("Cancel active schedule and playback before replacing audio");
  Os.rename(tmp.getAbsolutePath(),file(c,id).getAbsolutePath());
 }
 static void remove(Context c,String id)throws IOException{
  if(!editable(c,id))throw new IllegalStateException("Cancel active schedule and playback before removing audio");
  File f=file(c,id);if(f.exists()&&!f.delete())throw new IOException("Cannot remove audio");
 }
}
