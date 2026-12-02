/** Public streaming endpoints, not downloaded recordings. CDN URLs can change.
 * Egypt HLS: https://github.com/aabdelghani/quran-radio-cairo-webos
 * MP3 relay: same project, explicitly identified as a third-party relay.
 * Saudi HLS: https://publiciptv.com/channels/holyquranradiosa
 * Official websites remain available if the browser cannot decode the stream.
 */
export const LIVE_STATIONS=[
 {id:"cairo",title:"إذاعة القرآن الكريم من القاهرة",country:"مصر",official:"https://misrquran.gov.eg/",hls:"https://service.webvideocore.net/CL1olYogIrDWvwqiIKK7eCxOS4PStqG9DuEjAr2ZjZQtvS3d4y9r0cvRhvS17SGN/a_7a4vuubc6mo8.m3u8",mp3:"https://stream.zeno.fm/tv0x28xvyc9uv"},
 {id:"saudi",title:"إذاعة القرآن الكريم السعودية",country:"السعودية",official:"https://www.aloula.sa/ar/live/quranradio",hls:"https://live.kwikmotion.com/sbrksaquranradiolive/srpksaquranradio/playlist.m3u8",mp3:null}
] as const;
export function liveSource(index:number,hlsSupported:boolean,relay=false){
 const station=LIVE_STATIONS[index];if(!station)return null;
 return hlsSupported&&!relay?{url:station.hls,relay:false}:station.mp3?{url:station.mp3,relay:true}:null;
}
export function stepStation(index:number,delta:number){return (index+delta+LIVE_STATIONS.length)%LIVE_STATIONS.length;}
