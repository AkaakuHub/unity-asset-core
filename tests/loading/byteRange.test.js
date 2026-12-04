import { describe, expect, test } from 'bun:test'
import { parseUnityFile } from '../../index.js'

describe('parseUnityFile', () => {
    test('reads only the selected Uint8Array range', () => {
        const backingBuffer = new Uint8Array(32)
        backingBuffer.set(new TextEncoder().encode('UnityFS'))
        const selectedRange = backingBuffer.subarray(24, 28)

        expect(() => parseUnityFile(selectedRange)).toThrow('Unity source does not contain an asset manager')
    })
})
