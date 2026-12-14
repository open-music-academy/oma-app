// Generates the small, self-made media files of the test fixture. The results are committed;
// run this only when a file needs to change:  node e2e/fixture/media/generate.js
import zlib from 'node:zlib';
import path from 'node:path';
import url from 'node:url';
import { promises as fs } from 'node:fs';
import { chromium } from '@playwright/test';

const outDir = path.dirname(url.fileURLToPath(import.meta.url));

// CRC-32 as required by the PNG format
function crc32(buffer) {
  // biome-ignore-start lint/suspicious/noBitwiseOperators: carried over from an eslint-disable comment
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let k = 0; k < 8; k += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return ~crc >>> 0;
  // biome-ignore-end lint/suspicious/noBitwiseOperators: carried over from an eslint-disable comment
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
}

function createPng({ width, height, pixel }) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // color type RGB
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 3 + 1);
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = pixel(x, y);
      raw[rowStart + 1 + x * 3] = r;
      raw[rowStart + 2 + x * 3] = g;
      raw[rowStart + 3 + x * 3] = b;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function createWav({ seconds, frequency, sampleRate = 8000 }) {
  const sampleCount = seconds * sampleRate;
  const data = Buffer.alloc(sampleCount * 2);
  for (let i = 0; i < sampleCount; i += 1) {
    const fade = Math.min(1, i / 400, (sampleCount - i) / 400);
    data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * frequency * i) / sampleRate) * 12000 * fade), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240">
  <rect width="400" height="240" fill="#e8f0fe"/>
  <g stroke="#1a3d7c" stroke-width="2">
    <line x1="20" y1="80" x2="380" y2="80"/><line x1="20" y1="100" x2="380" y2="100"/>
    <line x1="20" y1="120" x2="380" y2="120"/><line x1="20" y1="140" x2="380" y2="140"/>
    <line x1="20" y1="160" x2="380" y2="160"/>
  </g>
  <g fill="#1a3d7c">
    <ellipse cx="120" cy="150" rx="12" ry="9"/><ellipse cx="200" cy="130" rx="12" ry="9"/><ellipse cx="280" cy="110" rx="12" ry="9"/>
  </g>
  <text x="200" y="40" font-family="sans-serif" font-size="22" text-anchor="middle" fill="#1a3d7c">E2E test image</text>
</svg>
`;

const musicXml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="3.1">
  <work><work-title>E2E Test Score</work-title></work>
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><type>quarter</type></note>
    </measure>
    <measure number="2">
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration><type>half</type></note>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration><type>half</type></note>
      <barline location="right"><bar-style>light-heavy</bar-style></barline>
    </measure>
  </part>
</score-partwise>
`;

const mei = `<?xml version="1.0" encoding="UTF-8"?>
<mei xmlns="http://www.music-encoding.org/ns/mei" meiversion="4.0.1">
  <meiHead><fileDesc><titleStmt><title>E2E Test Score</title></titleStmt><pubStmt/></fileDesc></meiHead>
  <music><body><mdiv><score>
    <scoreDef meter.count="4" meter.unit="4" key.sig="0"><staffGrp><staffDef n="1" lines="5" clef.shape="G" clef.line="2"/></staffGrp></scoreDef>
    <section>
      <measure n="1"><staff n="1"><layer n="1">
        <note pname="c" oct="4" dur="4"/><note pname="e" oct="4" dur="4"/><note pname="g" oct="4" dur="4"/><note pname="c" oct="5" dur="4"/>
      </layer></staff></measure>
      <measure n="2" right="end"><staff n="1"><layer n="1">
        <note pname="g" oct="4" dur="2"/><note pname="c" oct="4" dur="2"/>
      </layer></staff></measure>
    </section>
  </score></mdiv></body></music>
</mei>
`;

const csv = `Composer;Work;Year
Composer A;Sonata in C;1780
Composer B;Prelude in G;1835
Composer C;Etude in E;1902
`;

async function createWithBrowser() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // A PDF with two pages, printed by Chromium
  await page.setContent(`<html><body style="font-family:sans-serif">
    <h1>E2E test document</h1><p>Page one of the test PDF.</p>
    <div style="page-break-after:always"></div>
    <h1>Second page</h1><p>Page two of the test PDF.</p></body></html>`);
  const pdf = await page.pdf({ format: 'A5' });

  // Short WebM video and audio, recorded from a canvas and an oscillator with MediaRecorder
  await page.setContent('<canvas id="c" width="320" height="180"></canvas>');
  const record = (kind, ms) =>
    page.evaluate(
      async ({ recordKind, durationMs }) => {
        let stream;
        let stop = () => {};
        if (recordKind === 'video') {
          const canvas = document.getElementById('c');
          const ctx = canvas.getContext('2d');
          let frame = 0;
          const timer = setInterval(() => {
            frame += 1;
            ctx.fillStyle = `hsl(${(frame * 6) % 360}, 60%, 70%)`;
            ctx.fillRect(0, 0, 320, 180);
            ctx.fillStyle = '#1a3d7c';
            ctx.font = '24px sans-serif';
            ctx.fillText(`E2E video ${frame}`, 70, 100);
          }, 40);
          stop = () => clearInterval(timer);
          stream = canvas.captureStream(25);
        } else {
          const audioContext = new AudioContext();
          const oscillator = audioContext.createOscillator();
          oscillator.frequency.value = 330;
          const destination = audioContext.createMediaStreamDestination();
          oscillator.connect(destination);
          oscillator.start();
          stop = () => oscillator.stop();
          stream = destination.stream;
        }
        const recorder = new MediaRecorder(stream, {
          mimeType: recordKind === 'video' ? 'video/webm;codecs=vp8' : 'audio/webm;codecs=opus'
        });
        const chunks = [];
        recorder.ondataavailable = event => chunks.push(event.data);
        const done = new Promise(resolve => {
          recorder.onstop = resolve;
        });
        recorder.start();
        await new Promise(resolve => {
          setTimeout(resolve, durationMs);
        });
        recorder.stop();
        stop();
        await done;
        const buffer = await new Blob(chunks).arrayBuffer();
        return Array.from(new Uint8Array(buffer));
      },
      { recordKind: kind, durationMs: ms }
    );

  const video = Buffer.from(await record('video', 2000));
  const audio = Buffer.from(await record('audio', 2000));

  await browser.close();
  return { pdf, video, audio };
}

const { pdf, video, audio } = await createWithBrowser();

const files = {
  'e2e-image.png': createPng({ width: 320, height: 200, pixel: (x, y) => [80 + (x % 160), 120 + (y % 100), 200] }),
  'e2e-image-2.png': createPng({
    width: 200,
    height: 200,
    pixel: (x, y) => ((Math.floor(x / 25) + Math.floor(y / 25)) % 2 ? [30, 60, 120] : [230, 230, 240])
  }),
  'e2e-image.svg': svg,
  'e2e-audio.wav': createWav({ seconds: 2, frequency: 440 }),
  'e2e-audio.webm': audio,
  'e2e-video.webm': video,
  'e2e-document.pdf': pdf,
  'e2e-score.musicxml': musicXml,
  'e2e-score.mei': mei,
  'e2e-list.csv': csv
};

for (const [name, content] of Object.entries(files)) {
  await fs.writeFile(path.resolve(outDir, name), content);
  console.log(`${name}: ${Buffer.byteLength(content)} bytes`);
}
