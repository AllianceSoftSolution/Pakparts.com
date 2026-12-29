#!/usr/bin/env node
// ponytail: Device Hub shim for Expo SDK 54 on Xcode 27. Drop when upgrading to SDK 58+.
const fs = require('fs');
const path = require('path');

const cliRoot = path.join(
  __dirname,
  '..',
  'node_modules',
  'expo',
  'node_modules',
  '@expo',
  'cli',
  'build',
  'src'
);

const files = {
  prerequisite: path.join(cliRoot, 'start/doctor/apple/SimulatorAppPrerequisite.js'),
  ensureRunning: path.join(cliRoot, 'start/platforms/ios/ensureSimulatorAppRunning.js'),
  deviceManager: path.join(cliRoot, 'start/platforms/ios/AppleDeviceManager.js'),
  simctl: path.join(cliRoot, 'start/platforms/ios/simctl.js'),
};

function mustExist(file) {
  if (!fs.existsSync(file)) {
    console.warn(`[patch-devicehub] skip — missing ${path.relative(process.cwd(), file)}`);
    return false;
  }
  return true;
}

function patchPrerequisite(file) {
  let src = fs.readFileSync(file, 'utf8');
  if (src.includes('com.apple.dt.Devices') && src.includes('DeviceHub')) {
    return false;
  }

  src = src.replace(
    `async function getSimulatorAppIdViaAppleScriptAsync() {
    try {
        return (await (0, _osascript().execAsync)('id of app "Simulator"')).trim();
    } catch  {
    // This error may occur in CI where the user intends to install just the simulators but no
    // Xcode, or when Simulator.app is not registered in LaunchServices (e.g. Xcode on an
    // external or renamed volume).
    }
    return null;
}`,
    `async function getSimulatorAppIdViaAppleScriptAsync() {
    for (const name of ['Simulator', 'DeviceHub']) {
        try {
            return (await (0, _osascript().execAsync)(\`id of app "\${name}"\`)).trim();
        } catch  {}
    }
    return null;
}`
  );

  src = src.replace(
    `async function getSimulatorAppIdFromBundleAsync() {
    try {
        const { stdout: developerDir } = await (0, _spawnasync().default)('xcode-select', [
            '--print-path'
        ]);
        const simulatorInfoPlist = _path().default.join(developerDir.trim(), 'Applications', 'Simulator.app', 'Contents', 'Info.plist');
        const { stdout: bundleId } = await (0, _spawnasync().default)('defaults', [
            'read',
            simulatorInfoPlist,
            'CFBundleIdentifier'
        ]);
        return bundleId.trim() || null;
    } catch  {
    // Simulator.app not found at the expected path or xcode-select is unavailable.
    }
    return null;
}`,
    `async function getSimulatorAppIdFromBundleAsync() {
    try {
        const { stdout: developerDir } = await (0, _spawnasync().default)('xcode-select', [
            '--print-path'
        ]);
        const root = developerDir.trim();
        const candidates = [
            _path().default.join(root, 'Applications', 'Simulator.app', 'Contents', 'Info.plist'),
            _path().default.join(root, '..', 'Applications', 'DeviceHub.app', 'Contents', 'Info.plist'),
        ];
        for (const infoPlist of candidates) {
            try {
                const { stdout: bundleId } = await (0, _spawnasync().default)('defaults', [
                    'read',
                    infoPlist,
                    'CFBundleIdentifier'
                ]);
                if (bundleId.trim()) return bundleId.trim();
            } catch  {}
        }
    } catch  {}
    return null;
}`
  );

  src = src.replace(
    `if (result !== 'com.apple.iphonesimulator' && result !== 'com.apple.CoreSimulator.SimulatorTrampoline') {
            throw new _Prerequisite.PrerequisiteCommandError('SIMULATOR_APP', "Simulator is installed but is identified as '" + result + "'; don't know what that is.");
        }`,
    `if (result !== 'com.apple.dt.Devices' && result !== 'com.apple.iphonesimulator' && result !== 'com.apple.CoreSimulator.SimulatorTrampoline') {
            throw new _Prerequisite.PrerequisiteCommandError('SIMULATOR_APP', "Device Hub or Simulator is installed but is identified as '" + result + "'; don't know what that is.");
        }`
  );

  if (!src.includes('com.apple.dt.Devices')) {
    throw new Error('SimulatorAppPrerequisite patch failed to apply');
  }
  fs.writeFileSync(file, src);
  return true;
}

function patchEnsureRunning(file) {
  let src = fs.readFileSync(file, 'utf8');
  if (src.includes('DeviceHub') && src.includes("'-a', 'DeviceHub'")) {
    return false;
  }

  src = src.replace(
    `const zeroMeansNo = (await _osascript().execAsync('tell app "System Events" to count processes whose name is "Simulator"')).trim();`,
    `const zeroMeansNo = (await _osascript().execAsync('tell app "System Events" to count processes whose name is "Simulator" or name is "DeviceHub"')).trim();`
  );

  src = src.replace(
    `async function openSimulatorAppAsync(device) {
    const args = [
        '-a',
        'Simulator'
    ];
    if (device.udid) {
        // This has no effect if the app is already running.
        args.push('--args', '-CurrentDeviceUDID', device.udid);
    }
    await (0, _spawnasync().default)('open', args);
}`,
    `async function openSimulatorAppAsync(device) {
    try {
        const args = [
            '-a',
            'Simulator'
        ];
        if (device.udid) {
            args.push('--args', '-CurrentDeviceUDID', device.udid);
        }
        await (0, _spawnasync().default)('open', args);
    } catch  {
        // Xcode 27+: Simulator.app replaced by DeviceHub.app
        await (0, _spawnasync().default)('open', [
            '-a',
            'DeviceHub'
        ]).catch(()=>{});
        if (device.udid) {
            await (0, _spawnasync().default)('open', [
                \`devices://device/open?id=\${device.udid}\`
            ]).catch(()=>{});
        }
    }
}`
  );

  if (!src.includes('DeviceHub')) {
    throw new Error('ensureSimulatorAppRunning patch failed to apply');
  }
  fs.writeFileSync(file, src);
  return true;
}

function patchDeviceManager(file) {
  let src = fs.readFileSync(file, 'utf8');
  if (src.includes('application "DeviceHub"')) {
    return false;
  }

  src = src.replace(
    `async activateWindowAsync() {
        await (0, _ensureSimulatorAppRunning.ensureSimulatorAppRunningAsync)(this.device);
        // TODO: Focus the individual window
        await _osascript().execAsync(\`tell application "Simulator" to activate\`);
    }`,
    `async activateWindowAsync() {
        await (0, _ensureSimulatorAppRunning.ensureSimulatorAppRunningAsync)(this.device);
        // TODO: Focus the individual window
        try {
            await _osascript().execAsync(\`tell application "Simulator" to activate\`);
        } catch  {
            await _osascript().execAsync(\`tell application "DeviceHub" to activate\`).catch(()=>{});
        }
    }`
  );

  if (!src.includes('application "DeviceHub"')) {
    throw new Error('AppleDeviceManager patch failed to apply');
  }
  fs.writeFileSync(file, src);
  return true;
}

function patchSimctl(file) {
  let src = fs.readFileSync(file, 'utf8');
  if (src.includes('patch-devicehub:openurl')) {
    return false;
  }

  const oldFn = `async function openUrlAsync(device, options) {
    if (options.appId) {
        await (0, _profile.profile)(updateSimulatorLinkingPermissionsAsyncMemo, 'updateSimulatorLinkingPermissionsAsync')({
            udid: device.udid
        }, options);
    }
    try {
        // Skip logging since this is likely to fail.
        await simctlAsync([
            'openurl',
            resolveId(device),
            options.url
        ]);
    } catch (error) {
        var _error_stderr;
        if (!((_error_stderr = error.stderr) == null ? void 0 : _error_stderr.match(/Unable to lookup in current state: Shut/))) {
            throw error;
        }
        // If the device was in a weird in-between state ("Shutting Down" or "Shutdown"), then attempt to reboot it and try again.
        // This can happen when quitting the Simulator app, and immediately pressing \`i\` to reopen the project.
        // First boot the simulator
        await bootDeviceAsync({
            udid: resolveId(device)
        });
        // Finally, try again...
        return await openUrlAsync(device, options);
    }
}`;

  const newFn = `async function openUrlAsync(device, options) {
    if (options.appId) {
        await (0, _profile.profile)(updateSimulatorLinkingPermissionsAsyncMemo, 'updateSimulatorLinkingPermissionsAsync')({
            udid: device.udid
        }, options);
    }
    const udid = resolveId(device);
    // patch-devicehub:openurl — Xcode 27 Device Hub: wait + warm Expo Go before openurl
    await simctlAsync([
        'bootstatus',
        udid,
        '-b'
    ]).catch(()=>{});
    if (typeof options.url === 'string' && options.url.startsWith('exp://')) {
        await simctlAsync([
            'launch',
            udid,
            'host.exp.Exponent'
        ]).catch(()=>{});
        await new Promise((r)=>setTimeout(r, 1500));
    }
    try {
        // Skip logging since this is likely to fail.
        await simctlAsync([
            'openurl',
            udid,
            options.url
        ]);
    } catch (error) {
        var _error_stderr, _error_message;
        const msg = String(((_error_stderr = error.stderr) != null ? _error_stderr : '') + ' ' + ((_error_message = error.message) != null ? _error_message : ''));
        if (msg.match(/Unable to lookup in current state: Shut/)) {
            await bootDeviceAsync({
                udid
            });
            return await openUrlAsync(device, options);
        }
        // Device Hub race: openurl times out (code 60) until SpringBoard + Expo Go are ready
        if (msg.includes('code=60') || msg.includes('Operation timed out') || msg.includes('timed out')) {
            await simctlAsync([
                'launch',
                udid,
                'host.exp.Exponent'
            ]).catch(()=>{});
            await new Promise((r)=>setTimeout(r, 2500));
            await simctlAsync([
                'openurl',
                udid,
                options.url
            ]);
            return;
        }
        throw error;
    }
}`;

  if (!src.includes(oldFn.split('\n')[0])) {
    // try softer match
  }
  if (!src.includes('async function openUrlAsync(device, options)')) {
    throw new Error('simctl openUrlAsync not found');
  }
  if (!src.includes(oldFn)) {
    throw new Error('simctl openUrlAsync patch target mismatch — Expo CLI layout changed');
  }
  src = src.replace(oldFn, newFn);
  fs.writeFileSync(file, src);
  return true;
}

let changed = 0;
if (mustExist(files.prerequisite) && patchPrerequisite(files.prerequisite)) changed++;
if (mustExist(files.ensureRunning) && patchEnsureRunning(files.ensureRunning)) changed++;
if (mustExist(files.deviceManager) && patchDeviceManager(files.deviceManager)) changed++;
if (mustExist(files.simctl) && patchSimctl(files.simctl)) changed++;

if (changed) {
  console.log(`[patch-devicehub] applied ${changed} file(s) for Xcode 27 Device Hub`);
} else {
  console.log('[patch-devicehub] already applied (or @expo/cli not present)');
}
