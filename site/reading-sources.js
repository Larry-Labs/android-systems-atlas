const readingSources = {
  init: {title: "init.zygote64.rc · main", url: "https://android.googlesource.com/platform/system/core/+/refs/heads/main/rootdir/init.zygote64.rc"},
  zyg: {title: "ZygoteInit.java · main", url: "https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/com/android/internal/os/ZygoteInit.java"},
  server: {title: "SystemServer.java · main", url: "https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/java/com/android/server/SystemServer.java"},
  as: {title: "AudioService.java · main", url: "https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/audio/AudioService.java"},
  rc: {title: "audioserver.rc · main", url: "https://android.googlesource.com/platform/frameworks/av/+/refs/heads/main/media/audioserver/audioserver.rc"},
  main: {title: "main_audioserver.cpp · main", url: "https://android.googlesource.com/platform/frameworks/av/+/refs/heads/main/media/audioserver/main_audioserver.cpp"},
  rcsm: {title: "servicemanager.rc · main", url: "https://android.googlesource.com/platform/frameworks/native/+/refs/heads/main/cmds/servicemanager/servicemanager.rc"},
  manager: {title: "ServiceManager.cpp · main", url: "https://android.googlesource.com/platform/frameworks/native/+/refs/heads/main/cmds/servicemanager/ServiceManager.cpp"},
  service: {title: "AIDL backends", url: "https://source.android.com/docs/core/architecture/aidl/aidl-backends"},
  binder: {title: "Binder overview", url: "https://source.android.com/docs/core/architecture/ipc/binder-overview"},
  thread: {title: "Handle threads", url: "https://source.android.com/docs/core/architecture/ipc/binder-threading"},
  aidl: {title: "Android Interface Definition Language (AIDL)", url: "https://developer.android.com/develop/background-work/services/aidl"},
  carhal: {title: "Vehicle HAL (VHAL) overview", url: "https://source.android.com/docs/automotive/vhal"},
  activity: {title: "App startup time", url: "https://developer.android.com/topic/performance/vitals/launch-time"},
  atms: {title: "ActivityTaskSupervisor.java · android-17.0.0_r1", url: "https://android.googlesource.com/platform/frameworks/base/+/android-17.0.0_r1/services/core/java/com/android/server/wm/ActivityTaskSupervisor.java"},
  proc: {title: "ProcessList.java · master", url: "https://android.googlesource.com/platform/frameworks/base/+/master/services/core/java/com/android/server/am/ProcessList.java"},
  boot: {title: "About the Zygote processes", url: "https://source.android.com/docs/core/runtime/zygote"},
  fold: {title: "Learn about foldables", url: "https://developer.android.com/develop/ui/compose/layouts/adaptive/foldables/learn-about-foldables"},
  headless: {title: "Foreground and background user system handling", url: "https://source.android.com/docs/automotive/users_accounts/user_system"},
  splash: {title: "Splash screens", url: "https://developer.android.com/develop/ui/views/launch/splash-screen"},
  attach: {title: "core/java/android/app/ActivityThread.java - platform/frameworks/base - Git at Google", url: "https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/android/app/ActivityThread.java"},
  art: {title: "Configure ART", url: "https://source.android.com/docs/core/runtime/configure"},
  jit: {title: "Implement ART just-in-time compiler", url: "https://source.android.com/docs/core/runtime/jit-compiler"},
  modular: {title: "Mainline", url: "https://source.android.com/docs/core/ota/modular-system"},
  treble: {title: "Hardware abstraction layer (HAL) overview", url: "https://source.android.com/docs/core/architecture/hal"},
  hal: {title: "AIDL for HALs", url: "https://source.android.com/docs/core/architecture/aidl/aidl-hals"},
  vintf: {title: "Vendor interface object", url: "https://source.android.com/docs/core/architecture/vintf"},
  hidl: {title: "HIDL", url: "https://source.android.com/docs/core/architecture/hidl"},
  cam: {title: "Camera HAL", url: "https://source.android.com/docs/core/camera/camera3"},
  gki: {title: "Generic Kernel Image (GKI) project", url: "https://source.android.com/docs/core/architecture/kernel/generic-kernel-image"},
  kmi: {title: "Maintain a stable kernel module interface", url: "https://source.android.com/docs/core/architecture/kernel/stable-kmi"},
  input: {title: "Input", url: "https://source.android.com/docs/core/interaction/input"},
  cameraDevice: {title: "External USB cameras", url: "https://source.android.com/docs/core/camera/external-usb-cameras"}
};

export function sourcesFor(keys) {
  return [...new Set(keys)].map(key => readingSources[key]);
}
