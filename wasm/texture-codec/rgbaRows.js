export function flipRgbaRows(rgba, width, height) {
    const rowLength = width * 4
    const output = new Uint8Array(rgba.byteLength)
    for (let row = 0; row < height; row += 1) {
        const sourceOffset = row * rowLength
        output.set(
            rgba.subarray(sourceOffset, sourceOffset + rowLength),
            (height - row - 1) * rowLength,
        )
    }
    return output
}

export function flipRgbaRowsInPlace(rgba, width, height) {
    const rowLength = width * 4
    const row = new Uint8Array(rowLength)
    for (let top = 0; top < Math.floor(height / 2); top += 1) {
        const topOffset = top * rowLength
        const bottomOffset = (height - top - 1) * rowLength
        row.set(rgba.subarray(topOffset, topOffset + rowLength))
        rgba.copyWithin(topOffset, bottomOffset, bottomOffset + rowLength)
        rgba.set(row, bottomOffset)
    }
    return rgba
}
