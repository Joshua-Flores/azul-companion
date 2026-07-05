// Generates public/pwa-192.png and public/pwa-512.png without any image deps:
// draws the tile motif into an RGBA buffer and encodes a PNG by hand (zlib + CRC32).
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const CERAMIC = [247, 242, 231, 255]
const TILES = [
  [59, 111, 201, 255], // blue
  [224, 169, 47, 255], // yellow
  [184, 67, 58, 255], // red
  [98, 176, 168, 255], // teal
]

function roundedRectCoverage(x, y, rx, ry, rw, rh, radius) {
  // 1 inside, 0 outside; hard edges are fine at these sizes.
  if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) return 0
  const cx = Math.max(rx + radius, Math.min(x, rx + rw - radius))
  const cy = Math.max(ry + radius, Math.min(y, ry + rh - radius))
  const dx = x - cx
  const dy = y - cy
  return dx * dx + dy * dy <= radius * radius ? 1 : 0
}

function draw(size) {
  const px = new Uint8Array(size * size * 4)
  const margin = size * 0.14
  const gap = size * 0.06
  const tile = (size - margin * 2 - gap) / 2
  const radius = tile * 0.18
  const rects = [
    [margin, margin, TILES[0]],
    [margin + tile + gap, margin, TILES[1]],
    [margin, margin + tile + gap, TILES[2]],
    [margin + tile + gap, margin + tile + gap, TILES[3]],
  ]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = CERAMIC
      for (const [rx, ry, c] of rects) {
        if (roundedRectCoverage(x + 0.5, y + 0.5, rx, ry, tile, tile, radius)) {
          color = c
          break
        }
      }
      const i = (y * size + x) * 4
      px[i] = color[0]
      px[i + 1] = color[1]
      px[i + 2] = color[2]
      px[i + 3] = color[3]
    }
  }
  return px
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function encodePng(px, size) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  // scanlines with filter byte 0
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    Buffer.from(px.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync(join(root, 'public'), { recursive: true })
for (const size of [192, 512]) {
  writeFileSync(join(root, 'public', `pwa-${size}.png`), encodePng(draw(size), size))
  console.log(`wrote public/pwa-${size}.png`)
}
