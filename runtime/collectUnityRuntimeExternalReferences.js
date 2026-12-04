export function collectUnityRuntimeExternalReferences(managers, document) {
    return managers.flatMap((manager) =>
        manager.assetFiles.flatMap((assetFile) =>
            assetFile.externals.map((external, index) => {
                const target = document.resolveExternalAssetFile(external.path)
                return {
                    sourceSerializedFileName: assetFile.name,
                    fileId: index + 1,
                    targetSerializedFileName: target?.name ?? null,
                }
            }),
        ),
    )
}
