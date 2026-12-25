# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.6.5] - 2026-12-25

### Changed

- **Breaking:** the second parameter of `Telephony.unPark()` is now `unParkFrom`, the phone number of the device where the call is parked, instead of `heldCallRef`. It is optional: `unPark(deviceId)` retrieves the call parked on `deviceId` itself. Calls that pass a call reference must be updated. Both parameters are strings, so neither TypeScript nor JavaScript reports an outdated call.

### Fixed

- `Telephony.unPark()` sent a `heldCallRef` field that is not part of the O2G API. It now sends `unParkFrom`, or no body when the call is parked on the same device.
- `Users.getLogins()` and `UsersManagement.getLogins()` now separate the node ids with a comma, as documented by O2G, instead of a semicolon. Only requests with several nodes are affected.
- `Messaging.deleteVoiceMessages()` now separates the message ids with a comma, as documented by O2G, instead of a semicolon. Only requests with several messages are affected.

## [2.6.4] - 2026-12-25

### Added

- `Telephony.makeCallEx()` accepts an optional `secretIdentity` parameter, which asks the public network to hide the calling identity of an external call. It must be used together with `callingNumber`; the O2G server ignores it otherwise. The field is only sent when it is `true`.

### Changed

- **Breaking:** in `Telephony.makeCallEx()`, the new `secretIdentity` parameter is placed before `loginName`, which remains the last parameter. Calls that pass `loginName` must be updated, e.g. `makeCallEx(deviceId, callee, autoAnswer, inhibitProgressTone, correlatorData, callingNumber, false, loginName)`. TypeScript reports outdated calls at compile time; in JavaScript there is no error: the login name is taken as `secretIdentity` and is no longer sent to the server.

### Fixed

- `PhoneSetProgramming.setAssociate()` now sends the associate number in the `number` field expected by the O2G server, instead of `associate`. The method signature is unchanged.
- The `PhoneSetProgramming` methods now accept `null` as `loginName` to designate the user of the current session, as documented, instead of throwing an error. `loginName` remains required in an administrator session.

## [2.6.3] - 2026-12-25

### Fixed

- `CallCenterStatistics.createContext()` and `CallCenterStatistics.updateContext()` sent a `PilotAbandonedCallsFilter` as `pilotFilter`, i.e. as a regular pilot filter. It is now sent as `pilotAbandonedCallFilter`, like the C# SDK.
- `StatsContext.filter` rejected a `PilotAbandonedCallsFilter` with an `Invalid filter type` error, which also made `createContext()` fail after the context had been created on the server.

## [2.6.2] - 2026-12-25

### Added

- `CallCenterStatistics.updateContext(context)` saves the changes made to the label, description or filter of an existing statistics context.
- `Telephony.makePrivateCall()` and `Telephony.makeBusinessCall()` accept an optional `autoAnswer` parameter. When it is omitted or `null`, the field is not sent.
- `O2G.isAdmin` indicates whether the current session has been opened by an administrator.
- `O2G.account` returns the new `Account` type: `loginName`, `o2gUserLoginName` (`oxeXXXXX`) and `goingToExpire` (password about to expire).
- `Call.CallCapabilities.canRedirectToDVA`.

### Changed

- **Breaking:** in `Telephony.makePrivateCall()` and `Telephony.makeBusinessCall()`, the new `autoAnswer` parameter is placed before `loginName`, which remains the last parameter. Calls that pass `loginName` must be updated, e.g. `makeBusinessCall(deviceId, callee, businessCode, null, loginName)`.
- `CallCenterAgent.setPause()` explicitly declares its `Promise<boolean>` return type. No behavior change.

### Fixed

- `Routing.deactivateRemoteExtension()` sent `selected: true`, i.e. the same request as `activateRemoteExtension()`, so the remote extension was never deactivated. It now sends `selected: false`.
- `CallCenterAgent.enter()` and `CallCenterAgent.exit()` called `/enter` and `/exit`; they now call `/enterPG` and `/exitPG`, like the Java and C# SDKs.
- `CallCenterManagement.addNormalTransition()` and `CallCenterManagement.addExceptionTransition()` omitted the trailing `/transitions` path segment in the request URL.
- `Telephony.park()` threw an exception when `parkTo` was omitted or `null`, although the parameter is documented as optional. The call is now parked on the current device.

### Security

- Security and robustness improvements. Upgrading is recommended for all users.

## [2.6.1] - 2026-11-03

### Security

- Bumped `undici` to `^7.30.1` to fix high-severity advisories in `7.0.0 - 7.30.0`, including TLS certificate validation bypasses (dropped TLS options in `Agent` and connect options in `BalancedPool`) that affect the SDK's TLS connections to O2G servers, plus TLS 1.2 renegotiation DoS and response splitting/desync issues. Stays on the 7.x line (no breaking change).
- Bumped `adm-zip` to `^0.6.1` to fix high-severity advisories in `<=0.6.0` (zip-bomb memory allocation, symlink-based arbitrary file overwrite, SUID/SGID preservation and related DoS). This is a `adm-zip` major bump.

## [2.6.0] - 2026-10-26

First release targeting O2G 2.8. The SDK minor version is incremented for each new O2G version supported (`2.5.x` targeted O2G 2.7.5).

### Added

- `Telephony.makePilotOrRSIConsultationCall(deviceId, pilot, pilotTransferMode, correlatorData, callProfile, loginName)` initiates a consultation call to a CCD pilot or RSI point with an explicit transfer mode, given by the new `PilotTransferMode` enum: `ForceSupervised` (the pilot performs call distribution), `ForceNotSupervised` (no distribution, so the call can be transferred whatever the agent availability) or `NotForced` (the pilot's own configuration decides). Requires O2G 2.8.
- `Telephony.putDeviceInService(deviceId)` and `Telephony.putDeviceOutOfService(deviceId)`. The resulting state change is notified through `ON_DEVICE_STATE_MODIFIED` and `ON_USER_STATE_MODIFIED`. Requires O2G 2.8.
- `Telephony.attachData()` accepts an optional fourth parameter `callProfile`, to associate a call profile (ACR skills) with an existing call. `correlatorData` may now be `null` when only a call profile is attached.
- `CallCenterRealtime.ON_AGENT_POS_RTI_CHANGED` event (`OnAgentPOSRtiChanged`), delivered at the end of each statistic observation period with the time spent by a CCD agent in each phone state (`phoneStateDistribution`, or `getDuration(state)` for a single state).
- `PartyInfoType.typeOfExternalNumber` indicates whether an external number is national or international, through the new `TypeOfNumber` enum; `null` for internal parties. Requires O2G 2.8.
- `PbxStatus.ctiSecuredLink`, `PbxStatus.afeConnectionStatus` and `PbxStatus.afeRTIStatus`.
- `CallCause.NETWORK_NOT_OBTAINABLE`.

### Changed

- When calling a pilot, `acdCall` is now only sent in the request when it carries something: a forced transfer mode or a call profile. With `NotForced` (or no mode) and no call profile, the request no longer contains an empty `acdCall` object.

### Deprecated

- `Telephony.makePilotOrRSISupervisedTransferCall()`: use `makePilotOrRSIConsultationCall()` with `PilotTransferMode.ForceSupervised`, which is exactly what the deprecated method now delegates to.

### Removed

- The `afeKey` getter on `OnAgentRtiChanged`, `OnPilotRtiChanged`, `OnQueueRtiChanged`, `OnAgentProcessingGroupRtiChanged` and `OnOtherProcessingGroupRtiChanged`. Code reading `event.afeKey` no longer compiles under TypeScript and gets `undefined` in JavaScript.

### Fixed

- `Telephony.attachData()` serialized the call profile with `JSON.stringify` directly. `CallProfile` keeps its skills in a private (`#`) field, which `JSON.stringify` ignores, so the server always received `skills: {}`. The profile is now serialized with `toJson()`, as `makePilotOrRSIConsultationCall()` already did.

## [2.5.12] - 2026-08-08

### Fixed

- Documentation: `O2G.analytics` prerequisites corrected. The service requires **three cumulative** conditions — the `ANALYTICS` license, SSH enabled on every OmniPCX Enterprise node, and an **administrator session** (it is unavailable to user and supervised sessions whatever the license). If any one is missing every method returns `null`, with no exception and nothing logged. The README services table previously listed `O2G.analytics` as requiring **no license at all**; the class JSDoc named the three conditions but never stated the silent-`null` consequence. Corrected in the class JSDoc, in all four method JSDoc blocks, and in the README. No code change.
- Documentation: the README services table gained a "Session / other prerequisites" column. A license-only table was misleading, since two of the three Analytics prerequisites are not licenses. The table also now records that the `CONTACTCENTER_SVCS` license applies in CAPEX mode, with 40 `api-tel-f` subscriptions as the OPEX (Purple On Demand) equivalent.
- Documentation: the `CallCenterManagement`, `CallCenterPilot` and `CallCenterStatistics` JSDoc all named a `CONTACTCENTER_SERVICE` license; the correct value is `CONTACTCENTER_SVCS`, as already used in the README table and in `Subscription`. The three service JSDoc blocks were the only remaining users of the wrong name.
- Documentation: `CallCenterRealtime` JSDoc named no license at all, so the `CONTACTCENTER_SVCS` requirement listed in the README table was unbacked by the sources. All four `CONTACTCENTER_SVCS` services now state the license, with the CAPEX/OPEX alternative, in their class JSDoc.

### Added

- `O2G.O2G_SERVER_SWITCHED` is now exposed as a static accessor on the `O2G` facade. The event itself has been emitted since 2.5.5 and documented in the README, but the accessor was never added, so `O2G.on(O2G.O2G_SERVER_SWITCHED, ...)` failed to compile under TypeScript (`TS2339`) and silently registered a listener under the event name `undefined` in JavaScript. The event name is unchanged (`"serverSwitched"`), so code that worked around this with the string literal keeps working. The handler receives `{ from: Host, to: Host }`, and because geographic failover is permanent the event is emitted at most once per process.

### Fixed

- The `O2G_SERVER_SWITCHED` event is now emitted *after* the internal current-host update rather than before it. `EventEmitter` dispatches synchronously, so a handler that read `O2G.currentHost` during the event previously observed the primary — the server just left behind — instead of the secondary now in use.
- README: the two `O2G_SERVER_SWITCHED` examples interpolated the `Host` objects directly (`${from}`), printing `[object Object]`; they now read `from.privateAddress` / `to.privateAddress`. Added guidance to register the listener between `initialize()` and `login()`, since failover can occur during the initial connection retries — before `login()` resolves.

## [2.5.11] - 2026-07-01

### Fixed

- Chunk eventing now honors `TlsOptions`. The chunk-eventing stream opened its connection with the global `fetch`, bypassing the SDK's TLS configuration, so a custom CA or `allowSelfSigned` applied to REST calls but not to the event stream. The TLS-scoped undici `Agent` created once in the `Application` constructor is now threaded down to `ChunkEventing` and passed as the fetch `dispatcher`, so the event stream validates the server certificate with the same rules as every other SDK request. No API change.

## [2.5.10] - 2026-06-27

### Fixed

- `Subscription.Builder` now resets its state after each `build()` call, matching the behavior of `O2GServers.Builder`. Previously, event packages accumulated silently across successive `build()` calls.
- `SessionMonitoringPolicy.onEventError()` now logs unhandled listener exceptions via the SDK logger (respecting `O2G.setLogLevel()`) instead of silently discarding them. The log message includes the error stack via a `{}` placeholder.
- `SupervisedAccount` documentation corrected: the constructor is private; examples now show the factory methods `withLoginName()` and `withPhoneNumber()`.

## [2.5.9] - 2026-06-07

### Added

- TLS certificate validation support via a new `TlsOptions` class, passed as the optional fourth argument to `O2G.initialize()`. Three modes: system truststore (default), custom CA (PEM chain) via `TlsOptions.Builder.ca(pem)`, and `allowSelfSigned()` (scoped to the SDK only — does not affect the whole process, unlike `NODE_TLS_REJECT_UNAUTHORIZED=0`).
- `TlsOptions.Builder.rejectInsecureEnvironment()` causes `initialize()` to throw if `NODE_TLS_REJECT_UNAUTHORIZED=0` is detected; a `console.warn` is always emitted when that environment variable is set.
- The TLS-scoped undici `Agent` is created once in the `Application` constructor and reused across all reconnections.
