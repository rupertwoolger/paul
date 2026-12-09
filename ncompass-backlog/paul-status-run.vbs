' Runs paul-status.js with no window (Windows scheduled task "Paul status", every 3 minutes).
Set sh = CreateObject("WScript.Shell")
dir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
sh.Run """C:\Program Files\nodejs\node.exe"" """ & dir & "\paul-status.js""", 0, True
