"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { ensureFlacForScan, publishUpload, createWavConversionQueue } = require("../dist/services/audio-files");
const { getAudioFormat, downloadDisposition } = require("../dist/utils/audio-format");
const { isXAccelEnabled, sendAccelRedirect } = require("../dist/utils/x-accel");

async function withDirectory(action) {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), "wavcloud-server-test-"));
    try { await action(directory); }
    finally { await fs.rm(directory, { recursive: true, force: true }); }
}

async function conversionCommand(command, args) {
    if (command === "ffmpeg") {
        await fs.writeFile(args.at(-1), Buffer.alloc(2048, 1));
        return { stdout: "" };
    }
    if (command === "ffprobe") return { stdout: "flac\n" };
    throw new Error(`Unexpected command: ${command}`);
}

test("scan preserves WAV when an unrelated same-name FLAC already exists", async () => {
    await withDirectory(async directory => {
        const wav = path.join(directory, "song.wav");
        const flac = path.join(directory, "song.flac");
        await fs.writeFile(wav, "new recording");
        await fs.writeFile(flac, "older recording");
        assert.equal(await ensureFlacForScan(wav, conversionCommand), wav);
        assert.equal(await fs.readFile(wav, "utf8"), "new recording");
        assert.equal(await fs.readFile(flac, "utf8"), "older recording");
    });
});

test("successful conversion publishes FLAC before removing WAV", async () => {
    await withDirectory(async directory => {
        const wav = path.join(directory, "song.wav");
        const flac = path.join(directory, "song.flac");
        await fs.writeFile(wav, "source audio");
        assert.equal(await ensureFlacForScan(wav, conversionCommand), flac);
        assert.equal((await fs.stat(flac)).size, 2048);
        await assert.rejects(fs.stat(wav), { code: "ENOENT" });
    });
});

test("failed conversion leaves the WAV and removes partial output", async () => {
    await withDirectory(async directory => {
        const wav = path.join(directory, "song.wav");
        await fs.writeFile(wav, "source audio");
        const fail = async (_command, args) => {
            await fs.writeFile(args.at(-1), "partial");
            throw new Error("ffmpeg failed");
        };
        assert.equal(await ensureFlacForScan(wav, fail), wav);
        assert.equal(await fs.readFile(wav, "utf8"), "source audio");
        assert.deepEqual(await fs.readdir(directory), ["song.wav"]);
    });
});

test("upload never replaces an existing file and retains WAV if conversion fails", async () => {
    await withDirectory(async directory => {
        const existing = path.join(directory, "song.mp3");
        const temporary = path.join(directory, ".upload.tmp");
        await fs.writeFile(existing, "existing audio");
        await fs.writeFile(temporary, "new audio");
        await assert.rejects(publishUpload(temporary, existing), { code: "EEXIST" });
        assert.equal(await fs.readFile(existing, "utf8"), "existing audio");
        const wav = path.join(directory, "song.wav");
        const fail = async () => { throw new Error("ffmpeg failed"); };
        assert.equal(await publishUpload(temporary, wav, fail), wav);
        assert.equal(await fs.readFile(wav, "utf8"), "new audio");
    });
});

test("upload publishes non-WAV files with world-readable 0644 permissions", async () => {
    await withDirectory(async directory => {
        const temporary = path.join(directory, ".upload.tmp");
        const mp3 = path.join(directory, "track.mp3");
        await fs.writeFile(temporary, "mp3 audio", { mode: 0o600 });
        await fs.chmod(temporary, 0o600);
        assert.equal(await publishUpload(temporary, mp3), mp3);
        assert.equal(await fs.readFile(mp3, "utf8"), "mp3 audio");
        if (process.platform !== "win32") {
            const stat = await fs.stat(mp3);
            assert.equal(stat.mode & 0o777, 0o644);
        }
    });
});

test("upload publishes WAV immediately and rejects when same-name FLAC exists", async () => {
    await withDirectory(async directory => {
        const temporary = path.join(directory, ".upload.tmp");
        const wav = path.join(directory, "track.wav");
        await fs.writeFile(temporary, "wav audio");
        assert.equal(await publishUpload(temporary, wav), wav);
        assert.equal(await fs.readFile(wav, "utf8"), "wav audio");

        const duplicateTmp = path.join(directory, ".dup.tmp");
        const otherWav = path.join(directory, "existing.wav");
        const existingFlac = path.join(directory, "existing.flac");
        await fs.writeFile(duplicateTmp, "wav audio");
        await fs.writeFile(existingFlac, "flac audio");
        await assert.rejects(publishUpload(duplicateTmp, otherWav), { code: "EEXIST" });
        await assert.rejects(fs.stat(otherWav), { code: "ENOENT" });
    });
});

test("background WAV conversion queue serializes and deduplicates jobs", async () => {
    await withDirectory(async directory => {
        const first = path.join(directory, "a.wav");
        const second = path.join(directory, "b.wav");
        const missing = path.join(directory, "missing.wav");
        await fs.writeFile(first, "a");
        await fs.writeFile(second, "b");

        const events = [];
        let active = 0;
        let maxActive = 0;
        let finishAll;
        const done = new Promise(resolve => { finishAll = resolve; });

        const queue = createWavConversionQueue({
            convert: async wavPath => {
                active++;
                maxActive = Math.max(maxActive, active);
                await new Promise(resolve => setTimeout(resolve, 10));
                events.push(`convert:${path.basename(wavPath)}`);
                active--;
                return wavPath.replace(/\.wav$/, ".flac");
            },
            onConverted: async (username, wavPath, flacPath) => {
                events.push(`replace:${username}:${path.basename(wavPath)}->${path.basename(flacPath)}`);
                if (path.basename(wavPath) === "b.wav") finishAll();
            }
        });

        assert.equal(queue.enqueue("alice", first), true);
        assert.equal(queue.enqueue("alice", first), false, "duplicate WAV should be deduplicated");
        assert.equal(queue.enqueue("alice", second.replace(/\.wav$/, ".mp3")), false, "non-WAV should be ignored");
        assert.equal(queue.enqueue("alice", missing), true);
        assert.equal(queue.enqueue("alice", second), true);

        await done;
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(maxActive, 1, "conversions must run serially");
        assert.deepEqual(events, [
            "convert:a.wav",
            "replace:alice:a.wav->a.flac",
            "convert:b.wav",
            "replace:alice:b.wav->b.flac"
        ]);
        assert.equal(queue.pendingCount, 0);
    });
});

test("download advertises the source file's real audio format", () => {
    assert.deepEqual(getAudioFormat("song.flac"), { extension: ".flac", mime: "audio/flac" });
    assert.deepEqual(getAudioFormat("song.mp3"), { extension: ".mp3", mime: "audio/mpeg" });
    assert.match(downloadDisposition("song.flac", "한글 앨범"), /filename\*=UTF-8''[^;]+\.flac/);
});

test("x-accel helper builds encoded internal-media redirect headers", () => {
    const previousAccel = process.env.USE_X_ACCEL;
    const previousMusic = process.env.MUSIC_DIR;
    try {
        process.env.USE_X_ACCEL = "true";
        process.env.MUSIC_DIR = path.resolve("/mnt/music");
        assert.equal(isXAccelEnabled(), true);
        const headers = {};
        let sent = false;
        const reply = {
            header(name, value) { headers[name] = value; return this; },
            send() { sent = true; return this; }
        };
        sendAccelRedirect(reply, path.join(process.env.MUSIC_DIR, "admin", "앨범", "곡.mp3"), "audio/mpeg", "attachment");
        assert.equal(sent, true);
        assert.equal(headers["X-Accel-Redirect"], "/internal-media/admin/%EC%95%A8%EB%B2%94/%EA%B3%A1.mp3");
        assert.equal(headers["Content-Type"], "audio/mpeg");
        assert.equal(headers["Content-Disposition"], "attachment");
    } finally {
        if (previousAccel === undefined) delete process.env.USE_X_ACCEL; else process.env.USE_X_ACCEL = previousAccel;
        if (previousMusic === undefined) delete process.env.MUSIC_DIR; else process.env.MUSIC_DIR = previousMusic;
    }
});
