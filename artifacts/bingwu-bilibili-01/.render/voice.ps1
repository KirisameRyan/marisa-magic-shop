param([string]$Folder)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$synthType = [Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$streamType = [Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
$synth = $synthType::new()
$synth.Voice = $synthType::AllVoices | Where-Object { $_.DisplayName -eq 'Microsoft Kangkang' } | Select-Object -First 1
$synth.Options.SpeakingRate = 0.92
$synth.Options.AudioPitch = 0.96
foreach ($file in (Get-ChildItem -LiteralPath $Folder -Filter 'line-*.txt')) {
    $operation = $synth.SynthesizeTextToStreamAsync([IO.File]::ReadAllText($file.FullName))
    $task = $asTask.MakeGenericMethod($streamType).Invoke($null, @($operation))
    $task.Wait()
    $inputStream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($task.Result)
    $outputStream = [IO.File]::Create([IO.Path]::ChangeExtension($file.FullName, 'wav'))
    try { $inputStream.CopyTo($outputStream) } finally { $outputStream.Dispose(); $inputStream.Dispose() }
}
$synth.Dispose()
