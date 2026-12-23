'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const mm = require('music-metadata');
const { config } = require('../dist/config');
const metadata = require('../dist/services/metadata');
const { scanJobs, libraryStatus } = require('../dist/services/library-manager');
const { readSnapshot } = require('../dist/services/metadata-snapshots');
test('incremental scans, restart restoration, failed scans and concurrent uploads preserve the library', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'wavcloud-index-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const originalParse=mm.parseFile;
  t.after(()=>{mm.parseFile=originalParse;});
  config.MUSIC_DIR=root;
  config.LIBRARY_CACHE_DIR=path.join(root,'cache');
  const username='index-test';
  const directory=path.join(root,username);
  await fs.mkdir(directory);
  const first=path.join(directory,'first.flac');
  await fs.writeFile(first,'fake');
  let calls=0, report;
  mm.parseFile=async()=>{calls++;return{common:{title:'日本語',artist:'Artist'},format:{duration:10}};};
  assert.equal((await metadata.scanMusicDirectory(username,directory)).length,1);
  assert.equal(calls,1);
  await metadata.scanMusicDirectory(username,directory,progress=>{report=progress;});
  assert.equal(calls,1,'unchanged files must not parse metadata again');
  assert.equal(report.reused,1);
  await fs.utimes(first,new Date(),new Date(Date.now()+10000));
  await metadata.scanMusicDirectory(username,directory);
  assert.equal(calls,2,'modified files must be parsed');
  await fs.writeFile(path.join(directory,'cover.jpg'),'cover');
  const withCover=await metadata.scanMusicDirectory(username,directory);
  assert.equal(calls,3,'a new external cover must invalidate cached artwork metadata');
  assert.equal(withCover[0].hasArtwork,true);
  const probe=execFileSync(process.execPath,['-e',
    'const m=require(process.argv[1]);m.restoreLibrary(process.argv[2],process.argv[3]).then(ok=>console.log(JSON.stringify({ok,count:m.getCachedTracks(process.argv[2]).length,state:m.getLibraryState(process.argv[2])})))',
    require.resolve('../dist/services/metadata'),username,directory],{
      env:{...process.env,MUSIC_DIR:root,LIBRARY_CACHE_DIR:config.LIBRARY_CACHE_DIR},encoding:'utf8'});
  const restored=JSON.parse(probe.trim().split('\n').at(-1));
  assert.equal(restored.count,1);assert.equal(restored.ok,true);assert.equal(restored.state.fromSnapshot,true);
  await assert.rejects(metadata.scanMusicDirectory(username,path.join(root,'missing')));
  assert.equal(metadata.getCachedTracks(username).length,1);

  const second=path.join(directory,'second.flac'),upload=path.join(directory,'upload.flac');
  await fs.writeFile(second,'second');
  let unblock, started;
  const waiting=new Promise(resolve=>{started=resolve;});
  mm.parseFile=async file=>{
    calls++;
    if(file===second){started();await new Promise(resolve=>{unblock=resolve;});}
    return{common:{title:path.basename(file),artist:'Artist'},format:{duration:10}};
  };
  const job=scanJobs.start(username,directory);
  await waiting;
  assert.equal(scanJobs.start(username,directory),job,'startup and HTTP scans must share their running job');
  await fs.writeFile(upload,'uploaded');
  await metadata.indexUploadedTracks(username,[upload]);
  unblock();
  const result=await job.promise;
  assert.equal(result.length,3);
  assert.equal((await readSnapshot(config.LIBRARY_CACHE_DIR,username,directory)).entries.length,3);
  assert.equal(libraryStatus(username).libraryReady,true);
  mm.parseFile=async()=>({common:{title:'track'},format:{duration:10}});
  await fs.rm(first);
  const afterRemoval=await metadata.scanMusicDirectory(username,directory);
  assert.equal(afterRemoval.length,2,'a successful scan must remove deleted files');
});
test('cold library responds with readiness instead of a false empty success', async t => {
  const fastify=require('fastify');
  const auth=require('../dist/middleware/auth');
  const originalAuth=auth.authMiddleware;
  const originalParse=mm.parseFile;
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'wavcloud-cold-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  t.after(()=>{auth.authMiddleware=originalAuth;mm.parseFile=originalParse;});
  const username='cold-test';config.MUSIC_DIR=root;config.LIBRARY_CACHE_DIR=path.join(root,'cache');
  const directory=path.join(root,username);await fs.mkdir(directory);await fs.writeFile(path.join(directory,'cold.flac'),'cold');
  auth.authMiddleware=async request=>{request.user={username};};
  const app=fastify();t.after(()=>app.close());
  await app.register(require('../dist/routes/tracks').default);
  const cold=await app.inject('/');assert.equal(cold.statusCode,503);assert.equal(cold.json().code,'LIBRARY_NOT_READY');
  let started,finish;const waiting=new Promise(resolve=>{started=resolve;});
  mm.parseFile=async()=>{started();await new Promise(resolve=>{finish=resolve;});return{common:{title:'Cold'},format:{duration:10}};};
  const job=scanJobs.start(username,directory);await waiting;
  const request=await app.inject({method:'POST',url:'/scan/start'});
  assert.equal(request.json().id,job.state.id);
  assert.equal((await app.inject('/')).statusCode,503);
  finish();await job.promise;
  const ready=await app.inject('/');assert.equal(ready.statusCode,200);assert.equal(ready.json().length,1);
  assert.equal((await app.inject('/scan/status')).json().libraryReady,true);
});

test('replaceTrackFile swaps WAV track with converted FLAC across an active scan', async t => {
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'wavcloud-replace-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const originalParse=mm.parseFile;
  t.after(()=>{mm.parseFile=originalParse;});
  const username='replace-user';
  config.MUSIC_DIR=root;
  config.LIBRARY_CACHE_DIR=path.join(root,'cache');
  const directory=path.join(root,username);
  await fs.mkdir(directory);
  const wav=path.join(directory,'song.wav');
  const flac=path.join(directory,'song.flac');
  await fs.writeFile(wav,'wav');
  mm.parseFile=async file=>({common:{title:path.basename(file)},format:{duration:10}});
  await metadata.indexUploadedTracks(username,[wav]);
  assert.equal(metadata.getCachedTracks(username).length,1);
  assert.equal(metadata.getCachedTracks(username)[0].filePath,wav);

  const uploadedId=metadata.getCachedTracks(username)[0].id;
  // Change the WAV so the scan parses it again instead of reusing its metadata.
  await fs.utimes(wav,new Date(),new Date(Date.now()+10000));

  let started,finish;
  const waiting=new Promise(resolve=>{started=resolve;});
  mm.parseFile=async file=>{
    if(file===wav){started();await new Promise(resolve=>{finish=resolve;});}
    return{common:{title:path.basename(file)},format:{duration:10}};
  };
  const job=scanJobs.start(username,directory);
  await waiting;
  await fs.writeFile(flac,'flac');
  await fs.rm(wav);
  await metadata.replaceTrackFile(username,wav,flac);
  finish();
  const committed=await job.promise;
  assert.equal(committed.length,1);
  assert.equal(committed[0].filePath,flac);
  assert.equal(committed[0].id,uploadedId,'conversion must not change the track ID');
  const snapshot=await readSnapshot(config.LIBRARY_CACHE_DIR,username,directory);
  assert.equal(snapshot.entries.length,1);
  assert.equal(snapshot.entries[0].track.filePath,flac);
});

test('files that disappear during a scan are skipped, but a missing library is preserved', async t => {
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'wavcloud-vanish-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const originalParse=mm.parseFile;
  t.after(()=>{mm.parseFile=originalParse;});
  mm.parseFile=async file=>({common:{title:path.basename(file)},format:{duration:10}});
  const username='vanish-user';
  config.MUSIC_DIR=root;
  config.LIBRARY_CACHE_DIR=path.join(root,'cache');
  const directory=path.join(root,username);
  await fs.mkdir(directory);
  for(const name of ['converted.wav','deleted.flac','kept.flac']) await fs.writeFile(path.join(directory,name),name);
  const { renameSync, rmSync }=require('node:fs');
  let changed=false;
  const result=await metadata.scanMusicDirectory(username,directory,({currentFile})=>{
    if(currentFile!=='converted.wav'||changed) return;
    changed=true;
    renameSync(path.join(directory,'converted.wav'),path.join(directory,'converted.flac'));
    rmSync(path.join(directory,'deleted.flac'));
  });
  assert.deepEqual(result.map(track=>path.basename(track.filePath)).sort(),['converted.flac','kept.flac']);

  await fs.utimes(path.join(directory,'kept.flac'),new Date(),new Date(Date.now()+10000));
  await assert.rejects(metadata.scanMusicDirectory(username,directory,({phase,currentFile})=>{
    if(phase==='indexing'&&currentFile) rmSync(directory,{recursive:true,force:true});
  }));
  assert.equal(metadata.getCachedTracks(username).length,2,'a vanished mount must not empty the library');
});

test('a WAV keeps its own ID beside an unrelated FLAC and exposes earlier IDs', async t => {
  const { generateId, generateFileId, previousIds }=require('../dist/utils/hash');
  assert.equal(generateId('/m/song.wav'),generateFileId('/m/song.flac'));
  assert.equal(generateId('/m/song.mp3'),generateFileId('/m/song.mp3'));
  assert.ok(previousIds('/m/song.flac').includes(generateFileId('/m/song.wav')));
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'wavcloud-pair-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const originalParse=mm.parseFile;
  t.after(()=>{mm.parseFile=originalParse;});
  mm.parseFile=async file=>({common:{title:path.basename(file)},format:{duration:10}});
  const username='pair-user';
  config.MUSIC_DIR=root;
  config.LIBRARY_CACHE_DIR=path.join(root,'cache');
  const directory=path.join(root,username);
  await fs.mkdir(directory);
  await fs.writeFile(path.join(directory,'song.wav'),'wav');
  await fs.writeFile(path.join(directory,'song.flac'),'flac');
  assert.equal((await metadata.scanMusicDirectory(username,directory)).length,2);
  assert.equal((await readSnapshot(config.LIBRARY_CACHE_DIR,username,directory)).entries.length,2);
});
