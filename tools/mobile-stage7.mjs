// Prepare a native debug build from the complete repository.
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const target=process.argv[2];
if(!['ios','android'].includes(target))throw Error('Specify ios or android');
if(!existsSync('docs/kv3d/models.json')||!existsSync('docs/js/season.js'))throw Error('Missing web assets');
if(target==='ios'&&process.platform!=='darwin')throw Error('iOS requires macOS with Xcode');
if(!existsSync('node_modules/@capacitor/local-notifications/package.json'))
 execFileSync(process.platform==='win32'?'npm.cmd':'npm',['install','--no-save','@capacitor/local-notifications@8'],{stdio:'inherit'});
const cap=(action)=>execFileSync(process.platform==='win32'?'npx.cmd':'npx',['--no-install','cap',action,target],{stdio:'inherit'});
if(!existsSync(target))cap('add');
cap('sync');
if(target==='android')execFileSync(process.platform==='win32'?'gradlew.bat':'./gradlew',['assembleDebug'],{cwd:'android',stdio:'inherit'});
else execFileSync('xcodebuild',[...(existsSync('ios/App/App.xcworkspace')?['-workspace','ios/App/App.xcworkspace']:['-project','ios/App/App.xcodeproj']),'-scheme','App','-configuration','Debug','-destination','generic/platform=iOS Simulator','CODE_SIGNING_ALLOWED=NO','build'],{stdio:'inherit'});
