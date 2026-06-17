import { MatchResult } from './types'
import { writeFileSync, unlinkSync, readFileSync, existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const isConfigured = () =>
  typeof window === 'undefined' &&
  !!process.env.ZG_PRIVATE_KEY &&
  !!process.env.ZG_STORAGE_RPC

export async function uploadToStorage(data: unknown, label: string): Promise<string | null> {
  if (!isConfigured()) return null

  const tmpPath = join(tmpdir(), `${label}-${Date.now()}.json`)

  let rootHash: string | null = null
  try {
    const { ZgFile, Indexer } = await import('@0gfoundation/0g-storage-ts-sdk')
    const { ethers } = await import('ethers')

    writeFileSync(tmpPath, JSON.stringify(data), 'utf-8')

    const rpc = process.env.ZG_STORAGE_RPC!
    const indexerUrl = process.env.ZG_STORAGE_INDEXER ?? 'https://indexer-storage-testnet-turbo.0g.ai'
    const provider = new ethers.JsonRpcProvider(rpc)
    const signer = new ethers.Wallet(process.env.ZG_PRIVATE_KEY!, provider)

    const file = await ZgFile.fromFilePath(tmpPath)
    const [tree] = await file.merkleTree()

    const indexer = new Indexer(indexerUrl)
    const [, err] = await indexer.upload(file, rpc, signer)

    if (err) {
      console.error('[0G Storage] upload error:', err)
    } else {
      rootHash = tree?.rootHash() ?? null
    }
  } catch (e) {
    console.error('[0G Storage] error:', e)
  } finally {
    try { unlinkSync(tmpPath) } catch {}
  }
  return rootHash
}

export async function saveMatchResult(result: MatchResult): Promise<string | null> {
  return uploadToStorage(result, `match-${result.id}`)
}

// Download a previously stored replay by its 0G storage root hash.
export async function downloadFromStorage(rootHash: string): Promise<unknown | null> {
  if (typeof window !== 'undefined') return null
  const tmpPath = join(tmpdir(), `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.json`)
  let data: unknown = null
  try {
    const { Indexer } = await import('@0gfoundation/0g-storage-ts-sdk')
    const indexerUrl = process.env.ZG_STORAGE_INDEXER ?? 'https://indexer-storage-testnet-turbo.0g.ai'
    const indexer = new Indexer(indexerUrl)

    // download(rootHash, outputPath, withProof) — tolerate either return shape
    const ret: unknown = await (indexer as any).download(rootHash, tmpPath, true)
    const err = Array.isArray(ret) ? ret[ret.length - 1] : ret
    if (err) { console.error('[0G Storage] download error:', err) }

    if (existsSync(tmpPath)) {
      data = JSON.parse(readFileSync(tmpPath, 'utf-8'))
    }
  } catch (e) {
    console.error('[0G Storage] download error:', e)
  } finally {
    try { unlinkSync(tmpPath) } catch {}
  }
  return data
}
