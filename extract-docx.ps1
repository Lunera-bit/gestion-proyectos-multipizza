Add-Type -AssemblyName System.IO.Compression.FileSystem

$file = Get-ChildItem -LiteralPath 'D:\Descargas' -Filter 'Grupo 08_*Propuesta*.docx' | Select-Object -First 1
if (-not $file) { throw 'No se encontró el documento.' }
$zip = [System.IO.Compression.ZipFile]::OpenRead($file.FullName)
$entry = $zip.GetEntry('word/document.xml')
$reader = New-Object System.IO.StreamReader($entry.Open())
$xml = $reader.ReadToEnd()
$reader.Dispose()
$zip.Dispose()

$xml = $xml -replace '</w:p>', "`n"
$xml = $xml -replace '<w:tab[^>]*/>', "`t"
$text = $xml -replace '<[^>]+>', ''
$text = [System.Net.WebUtility]::HtmlDecode($text)
$text = $text -replace "`r`n", "`n"
[System.IO.File]::WriteAllText('D:\Temp\propuesta.txt', $text, [System.Text.Encoding]::UTF8)
$file.Name
(Get-Content -LiteralPath 'D:\Temp\propuesta.txt' | Measure-Object -Line).Lines
