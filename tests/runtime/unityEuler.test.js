import { expect, test } from 'bun:test'
import {
    unityEulerDegreesFromQuaternion,
    unityQuaternionFromEulerDegrees,
    writeUnityQuaternionFromEulerRadians,
} from '../../runtime/animation.js'

const unityEulerQuaternion = [
    0.12767944069578063,
    0.14487812541736914,
    0.2392983377447303,
    0.9515485246437885,
]

test('UnityのZ-X-Y順でEuler角とQuaternionを相互変換する', () => {
    const quaternion = unityQuaternionFromEulerDegrees([10, 20, 30])
    quaternion.forEach((value, index) =>
        expect(value).toBeCloseTo(unityEulerQuaternion[index], 12),
    )
    const euler = unityEulerDegreesFromQuaternion(quaternion)
    expect(euler[0]).toBeCloseTo(10, 12)
    expect(euler[1]).toBeCloseTo(20, 12)
    expect(euler[2]).toBeCloseTo(30, 12)
})

test('事前確保した配列へ同じUnity Quaternionを書き込む', () => {
    const output = new Float32Array(6)
    writeUnityQuaternionFromEulerRadians(
        output,
        1,
        Math.PI / 18,
        Math.PI / 9,
        Math.PI / 6,
    )
    unityEulerQuaternion.forEach((value, index) =>
        expect(output[index + 1]).toBeCloseTo(value, 6),
    )
})
