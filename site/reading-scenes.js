export const scenes = {
  process: {
    title: ["谁启动进程，谁发布服务？", "Who starts processes and publishes services?"],
    summary: ["从 init 出发，沿两条启动路径找到服务所在的进程。两边的服务都能向 servicemanager 注册。", "Follow two startup paths from init. Both branches publish services to servicemanager."],
    refs: ["init", "zyg", "server", "as", "rc", "main", "rcsm", "manager", "service"],
    flow: false,
    rows: [
      [["启动", "Startup"],
        {id: "zyg",title: "Zygote",sub: ["预加载运行环境", "Preload the runtime"],detail: ["Zygote 预加载常用类和资源。主 Zygote 在指定启动参数下派生 system_server。", "Zygote preloads classes and resources. The primary Zygote forks system_server when requested at startup."],refs: ["init", "zyg"]},
        {id: "init",title: "init",sub: ["读取服务配置", "Read service definitions"],detail: ["用户空间的第一个进程根据 rc 文件和触发条件启动服务。图中省略其他启动任务。", "The first userspace process starts services using rc definitions and triggers. Other boot tasks are omitted."],refs: ["init", "rc", "rcsm"]}
      ],
      [["服务进程", "Processes"],
        {id: "system",title: "system_server",sub: ["AudioService · 系统策略", "AudioService · policy"],detail: ["SystemServer 启动多个框架服务。AudioService 管理音量等系统音频行为，同一进程还承载其他服务。", "SystemServer starts many framework services. AudioService manages system audio behavior such as volume alongside other services in this process."],refs: ["server", "as"]},
        {id: "native",title: "audioserver",sub: "AudioFlinger · AudioPolicyService",detail: ["这两个原生服务共享进程，分别负责音频流处理和策略管理。服务对象和进程并非一一对应。", "These native services share a process. One handles streams and the other manages policy. Several service objects can live in one process."],refs: ["rc", "main"]}
      ],
      [["服务发现", "Discovery"],
        {id: "directory",title: "servicemanager",sub: ["名称与 Binder 引用", "Names and Binder references"],detail: ["init 单独启动服务目录进程。它检查调用方权限，保存已发布的服务引用，并响应查找。", "init starts the registry separately. It checks caller access, stores published references and handles lookups."],refs: ["rcsm", "manager"]},
        {id: "client",title: ["平台客户端", "Platform client"],sub: ["持有目标服务代理", "Holds the service proxy"],detail: ["以有权限的平台代码为例。普通应用一般从框架 API 进入，服务查找可以由框架完成并缓存。", "This example uses an authorized platform client. An app usually enters through a framework API, which may cache the result of lookup."],refs: ["service", "binder"]}
      ]
    ],
    edges: [
      {from: "init",to: "zyg",kind: "control",title: ["启动 Zygote", "Start Zygote"],detail: ["64 位配置用 app_process64 启动 Zygote，并传入 --start-system-server。", "The 64-bit rc example runs app_process64 with the Zygote and system-server options."],refs: ["init"]},
      {from: "zyg",to: "system",kind: "control",title: ["派生进程", "Fork process"],detail: ["ZygoteInit 调用 forkSystemServer。子进程进入系统服务启动流程。", "ZygoteInit calls forkSystemServer. The child enters system service startup."],refs: ["zyg", "server"]},
      {from: "init",to: "native",kind: "control",title: ["启动进程", "Start process"],detail: ["audioserver.rc 指定可执行文件和服务类，init 按配置启动原生进程。", "The rc entry supplies the native executable and service class to init."],refs: ["rc"]},
      {from: "system",to: "directory",kind: "control",title: ["发布 audio", "Publish audio"],detail: ["AudioService 的生命周期对象调用 publishBinderService，以 Context.AUDIO_SERVICE 发布 Binder 服务。", "The AudioService lifecycle publishes its Binder endpoint using Context.AUDIO_SERVICE."],refs: ["as"]},
      {from: "native",to: "client",kind: "reply",title: ["结果", "Result"],detail: ["客户端拿到引用后可直接向服务发起事务。图中蓝线表示一次同步请求的返回。", "With the reference, the client addresses the service directly. The blue line carries the synchronous reply."],refs: ["binder"]},
      {from: "client",to: "native",kind: "control",title: ["按引用调用", "Call proxy"],detail: ["Binder 驱动把请求送到对应的原生服务进程。目录不参与转发。", "The Binder driver delivers the call to the native service process. The registry is outside this transaction."],refs: ["binder"]},
      {from: "client",to: "directory",kind: "control",title: ["按名称查找", "Look up name"],detail: ["平台客户端按服务名发起 Binder 查询，权限和服务是否就绪都会影响结果。", "Platform code queries the registry over Binder. Access and service readiness affect the result."],refs: ["manager", "service"]},
      {from: "directory",to: "client",kind: "reply",title: ["服务引用", "Reference"],detail: ["查找成功时返回 Binder 引用，客户端据此构造接口代理。", "A successful lookup returns a Binder reference from which the client can obtain a typed proxy."],refs: ["service"]},
      {from: "native",to: "directory",kind: "control",title: ["注册原生服务", "Register services"],detail: ["audioserver 在创建两个服务后，分别调用 addService 注册各自的 Binder 端点。", "After creating the two services, audioserver calls addService for each Binder endpoint."],refs: ["main"]}
    ]
  },
  ipc: {
    title: ["拿到服务引用后，一次同步调用怎样往返？", "How does a synchronous Binder call return?"],
    summary: ["以两个进程中的 AIDL 接口为例。沿琥珀线读请求，再沿蓝线读返回。", "Follow a remote AIDL request in amber and the reply in blue."],
    refs: ["binder", "thread", "service", "manager", "aidl", "carhal"],
    flow: false,
    rows: [
      [["用户空间", "User space"],
        {id: "caller",title: ["调用代码", "Caller"],sub: ["传入参数，等待结果", "Pass arguments and wait"],detail: ["客户端从接口方法进入代理。同步调用会占用发起调用的线程，慢服务可能拖住界面。", "The caller enters through an interface method. A synchronous call blocks its thread, so a slow service can stall the UI."]},
        {id: "impl",title: ["服务实现", "Service method"],sub: ["执行方法", "Run the method"],detail: ["服务进程在接收线程执行方法，访问本地对象或继续调用别的服务。多线程访问共享状态需要同步。", "The receiving thread runs the method and may make further calls. Shared state requires synchronization."]}
      ],
      [["接口两端", "Endpoints"],
        {id: "proxy",title: "Proxy",sub: ["客户端进程 · 编码", "Client process · marshal"],detail: ["AIDL 生成的代理把参数写入 Parcel，并使用目标引用及事务码发起调用。", "The generated proxy writes arguments into a Parcel and issues the call using the target reference and transaction code."]},
        {id: "stub",title: "Stub",sub: ["服务进程 · 分发", "Service process · dispatch"],detail: ["服务侧的 Stub 根据事务码读出参数并调用实现，再编码同步结果。", "The service stub dispatches by transaction code, unpacks arguments and encodes the result."]}
      ],
      [["内核传输", "Kernel"],
        {id: "send",title: ["Binder 驱动", "Binder driver"],sub: ["识别目标对象", "Resolve the target"],detail: ["驱动在调用进程的引用表中解析目标。左右两格展示同一驱动的两项工作。", "The driver resolves the target in the caller's reference table. Both boxes describe work by the same driver."]},
        {id: "receive",title: ["事务投递", "Delivery"],sub: ["目标进程的接收缓冲", "Target receive buffer"],detail: ["驱动复制事务数据到目标可访问的缓冲，并让接收线程处理请求。", "The driver copies transaction data into a buffer accessible to the target and arranges for a receiving thread to handle it."]}
      ]
    ],
    edges: [
      {from: "caller",to: "proxy",kind: "control",title: ["接口方法", "Method"],detail: ["同进程方法调用进入代理，参数仍是调用方的本地值。", "A local method call enters the proxy with the caller’s local values."]},
      {from: "proxy",to: "send",kind: "control",title: ["提交事务", "Transact"],detail: ["代理通过 Binder 运行库提交目标引用、方法编号和序列化参数。", "The runtime submits the target reference, method code and marshalled arguments."]},
      {from: "send",to: "receive",kind: "control",title: ["投递参数", "Deliver arguments"],detail: ["驱动定位目标并复制事务内容。传递文件描述符时，接收方获得的是相应的描述符。", "The driver routes and copies the transaction. A transferred file descriptor becomes a descriptor in the receiving process."]},
      {from: "receive",to: "stub",kind: "control",title: ["唤醒并分发", "Dispatch"],detail: ["接收线程在用户态读出事务并进入 Stub。", "A receiving thread reads the transaction in userspace and dispatches it to the stub."]},
      {from: "stub",to: "impl",kind: "control",title: ["调用实现", "Invoke"],detail: ["Stub 解码参数并在服务进程内调用具体方法。", "The stub decodes parameters and invokes the method locally in the service."]},
      {from: "impl",to: "stub",kind: "reply",title: ["返回值", "Result"],detail: ["方法的结果先回到服务端的接口代码。", "The method returns to the service-side interface code."]},
      {from: "stub",to: "receive",kind: "reply",title: ["写回复", "Reply"],detail: ["同步方法把结果编码为回复事务交回驱动。", "For a synchronous method, the stub serializes a reply transaction for the driver."]},
      {from: "receive",to: "send",kind: "reply",title: ["交还结果", "Route reply"],detail: ["驱动把回复路由到等待本次调用的线程。", "The driver routes this reply to the waiting caller thread."]},
      {from: "send",to: "proxy",kind: "reply",title: ["唤醒调用者", "Wake caller"],detail: ["调用线程恢复，运行库取回回复缓冲。", "The calling thread resumes and the runtime receives the reply buffer."]},
      {from: "proxy",to: "caller",kind: "reply",title: ["解码结果", "Decode"],detail: ["代理读出返回值或异常，调用方继续执行。", "The proxy decodes the result or exception and the caller continues."]}
    ],
    notes: [
      [["调用前", "Before the call"],["服务先向 servicemanager 注册。平台客户端按名称获得引用，后续事务按引用投递。普通应用绑定自定义服务通常通过 bindService() 取得接口。", "Services register with servicemanager. Platform clients look up a reference once and address later calls to it. Apps typically obtain a bound service interface via bindService()."]],
      ["oneway",["跨进程 oneway 调用提交后即可返回。同一个 Binder 节点的异步事务串行处理。调用方若要知道业务完成，需要另行约定回调。", "Remote oneway calls return after submission. Asynchronous calls to the same Binder node are serialized. Completion needs an explicit mechanism such as a callback."]],
      [["同进程", "Local calls"],["相同进程、相同接口后端可直接调用本地对象，oneway 在本地调用时仍同步执行。", "A matching local implementation can be called directly. A local oneway method still executes synchronously."]],
      [["Android 版本", "Android versions"],["Android 10 增加 NDK 后端，Android 12 增加 Rust 后端。接口语言选择和是否跨进程是两个问题。", "The NDK backend arrived in Android 10 and Rust in 12. Backend choice alone does not imply a process crossing."]],
      [["设备形态", "Device forms"],["车载系统可以通过 VHAL 暴露车速等车辆属性。这里变化的是服务及权限，跨进程请求仍可沿上图阅读。", "A vehicle can expose properties such as speed via the VHAL. Service availability and access change while the same Binder model applies to AIDL calls."]]
    ]
  },
  framework: {
    title: ["冷启动时，应用进程从哪里来？", "Where does an app process come from?"],
    summary: ["以启动普通 Activity 且目标进程尚未创建为例。左侧发起启动，右侧把页面交给新进程。", "An Activity launch with no existing target process. Follow the request on the left and the new process on the right."],
    refs: ["activity", "atms", "proc", "boot", "fold", "headless", "splash", "attach"],
    flow: false,
    rows: [
      [["应用端", "Apps"],
        {id: "caller",title: ["桌面", "Launcher"],sub: ["启动目标 Activity", "Launch an activity"],detail: ["桌面根据选中的入口构造 Intent，交给系统解析目标和启动条件。", "The launcher builds an Intent for the selected entry and asks Android to resolve and start it."]},
        {id: "app",title: ["应用主线程", "App main thread"],sub: ["初始化并绘制首帧", "Initialize and draw"],detail: ["新进程向系统报到后接收应用绑定和 Activity 启动任务，执行生命周期回调并请求绘制。", "After attaching, the process receives application binding and activity launch work. Lifecycle callbacks prepare the first frame."]}
      ],
      ["system_server",
        {id: "task",title: ["任务管理 · ATMS", "Task manager · ATMS"],sub: ["选择任务和目标页面", "Select task and activity"],detail: ["ActivityTaskManagerService 负责 Activity 与任务。ActivityTaskSupervisor 检查承载目标的进程是否可用。", "ActivityTaskManagerService manages activities and tasks. ActivityTaskSupervisor checks whether a process is ready."]},
        {id: "process",title: ["进程管理 · AMS", "Process manager · AMS"],sub: ["分配应用进程", "Arrange app startup"],detail: ["ActivityManagerService 与 ProcessList 管理应用进程记录，并协调新进程启动和绑定。", "ActivityManagerService and ProcessList track processes and coordinate startup and binding."]}
      ],
      [["派生", "Fork"],
        {id: "zyg",title: "Zygote",sub: ["已有运行环境", "Preloaded runtime"],detail: ["在这条常见路径中，Zygote 等待进程请求，派生并配置应用进程。", "In this path Zygote accepts a process request, forks and specializes the child."]},
        {id: "child",title: ["应用进程", "App process"],sub: ["新身份与应用入口", "App identity and entry"],detail: ["子进程以应用身份进入应用运行环境。这里和右上角描述同一个进程。", "The child enters the runtime under the app identity. The upper-right box shows its main thread."]}
      ]
    ],
    edges: [
      {from: "caller",to: "task",kind: "control",title: ["启动请求", "Launch request"],detail: ["框架经 Binder 传递 Intent 及调用上下文，系统决定如何启动。", "The framework sends the Intent and caller context over Binder for the system to evaluate."]},
      {from: "task",to: "process",kind: "control",title: ["请求进程", "Request process"],detail: ["目标进程不存在时，任务管理侧异步请求创建进程，避免在原调用栈内等待创建。", "If no target process exists, the task side requests process startup asynchronously."],refs: ["atms", "proc"]},
      {from: "process",to: "zyg",kind: "control",title: ["启动参数", "Startup args"],detail: ["进程管理侧通过 Zygote 套接字发送进程启动参数。图示按需派生的路径。", "The process manager sends launch arguments over a Zygote socket for on-demand spawning."],refs: ["proc", "boot"]},
      {from: "zyg",to: "child",kind: "control",title: ["fork 与特化", "Fork and specialize"],detail: ["Zygote 通过 fork 创建子进程并配置身份和运行参数。", "Zygote forks a child and configures its credentials and runtime arguments."]},
      {from: "process",to: "app",kind: "control",title: ["绑定应用", "Bind app"],detail: ["进程可用后，系统把绑定工作交给应用线程，随后调度 Activity。", "Once attached, the system schedules binding and then activity launch in the app."]},
      {from: "child",to: "process",kind: "reply",title: ["进程报到", "Attach"],detail: ["新进程的应用线程向系统提供 Binder 接口，供后续调度。", "The app thread attaches its Binder interface to the system for subsequent scheduling."]}
    ],
    notes: [
      [["进程就绪后还要做什么？", "What follows process creation?"],["系统可以通过应用线程接口调度工作。应用主线程执行初始化、创建页面、布局和绘制，用户才能看到首帧。", "The system can now schedule work via the app thread. Initialization, activity creation, layout and drawing still separate process creation from the first frame."]],
      [["热启动", "Hot start"],["若目标 Activity 仍可恢复，系统可以把现有页面带回前台，省去新建进程的开销。", "When the activity can resume, Android can bring it forward and reuse the process."]],
      [["源码入口", "Source entry"],["从 Android 17 r1 的 ActivityTaskSupervisor.startSpecificActivity 追到 startProcessAsync。ProcessList 的链接用于对照开发分支。", "In Android 17 r1 follow ActivityTaskSupervisor.startSpecificActivity to startProcessAsync. The ProcessList link is a development-branch comparison."]],
      [["Android 版本", "Android versions"],["Android 12 起，系统在冷启动与温启动时提供统一启动画面，启动画面可见时应用首帧仍可能在准备。", "Android 12 introduced a system splash screen for cold and warm starts. The first app frame may still be in progress."]],
      [["设备形态", "Device forms"],["折叠屏展开可能触发配置变化和 Activity 重建。观察到 onCreate() 时还要看进程是否已存在。", "Unfolding can cause configuration changes and activity recreation. Check whether the process already existed when onCreate() ran."]]
    ]
  },
  runtime: {
    title: ["为什么第二次执行同一段代码可能更快？", "Why can the same code run faster later?"],
    summary: ["以刚安装的应用为例，跟踪尚未预编译的方法如何变成机器码。", "Follow a method that has no precompiled code when an app first runs."],
    refs: ["boot", "art", "jit", "modular"],
    flow: false,
    rows: [
      [["应用进程", "App process"],
        {id: "dex",title: "DEX",sub: ["方法字节码", "Method bytecode"],detail: ["DEX 文件保存运行时可识别的类和方法。运行时可直接解释方法或使用已有编译结果。", "DEX stores classes and methods that ART can interpret or execute using compiled code."]},
        {id: "art",title: "ART",sub: ["解释执行与计数", "Interpret and count"],detail: ["ART 执行方法，记录调用和热点信息，并在适当条件下触发编译。", "ART executes methods and collects runtime information to guide compilation."]}
      ],
      [["运行时", "Runtime"],
        {id: "cache",title: ["代码缓存", "Code cache"],sub: ["本进程内的机器码", "Process-local machine code"],detail: ["JIT 生成的机器码可在当前进程复用。进程结束会丢失这份内存缓存。", "Machine code produced by JIT is reused in the running process. The in-memory cache dies with it."]},
        {id: "jit",title: "JIT",sub: ["编译热点方法", "Compile hot methods"],detail: ["即时编译器根据运行时信息把选中的方法编译为目标处理器指令。", "The just-in-time compiler uses runtime information to generate native instructions for selected methods."]}
      ]
    ],
    edges: [
      {from: "dex",to: "art",kind: "data",title: ["读取字节码", "Read bytecode"],detail: ["运行时从加载的 DEX 获取目标方法的指令。", "The runtime reads method instructions from the loaded DEX file."]},
      {from: "art",to: "jit",kind: "control",title: ["请求编译", "Compile"],detail: ["热点达到运行时条件时，ART 可调度即时编译。触发条件依版本和配置而定。", "ART can schedule compilation when a method becomes hot. Thresholds depend on runtime policy."]},
      {from: "jit",to: "cache",kind: "data",title: ["写入机器码", "Store code"],detail: ["编译结果进入当前进程的代码缓存，后续调用可复用。", "Compiled instructions enter the process code cache for subsequent calls."]},
      {from: "cache",to: "dex",kind: "relation",title: ["对应方法", "Same method"],detail: ["缓存里的机器码与 DEX 中的同一方法相对应。原始 DEX 仍可用于其他执行方式。", "Cached instructions correspond to the original DEX method. The DEX remains available for other execution modes."]}
    ],
    notes: [
      [["跨进程重启能保留什么？", "What survives a restart?"],["ART 可以把热点记录保存为配置文件，供后台 dex2oat 提前编译常用方法。下次进程启动可使用这些持久化产物。", "ART can persist a profile of hot methods. Background dex2oat compilation can then produce artifacts for a later launch."]],
      [["JIT 与 AOT", "JIT and AOT"],["JIT 利用本次执行信息，AOT 提前生成可加载的代码。两者可与解释执行并存。", "JIT uses observations from this run. Ahead-of-time compilation produces loadable code earlier. Both can coexist with interpretation."]],
      [["Android 版本", "Android versions"],["Android 7 起 ART 结合解释、即时编译和基于配置文件的提前编译。", "From Android 7 ART combines interpretation, JIT and profile-guided ahead-of-time compilation."]],
      [["设备形态", "Device forms"],["设备的处理器指令集影响编译目标。即使都运行平板系统，ARM 与 x86 设备也要使用对应的机器码。", "The processor instruction set determines the compilation target. ARM and x86 tablets require different native instructions."]]
    ]
  },
  hal: {
    title: ["框架怎么连到厂商实现？", "How does the framework reach vendor code?"],
    summary: ["以跨 system/vendor 的稳定 AIDL 服务为例。上排核对兼容性，下排跟踪运行时调用。", "A stable AIDL HAL crossing system and vendor. Compare declarations above with runtime calls below."],
    refs: ["treble", "hal", "vintf", "hidl", "service", "cam", "carhal"],
    flow: false,
    rows: [
      [["兼容声明", "Compatibility"],
        {id: "matrix",title: ["框架兼容性矩阵", "Framework matrix"],sub: ["需要哪些接口", "Required interfaces"],detail: ["框架兼容性矩阵列出可接受的 HAL 版本与实例要求。", "The framework compatibility matrix lists acceptable HAL versions and required instances."]},
        {id: "manifest",title: ["设备清单", "Device manifest"],sub: ["提供哪些实例", "Provided instances"],detail: ["设备清单向 VINTF 声明设备提供的 HAL 和实例。实际运行时还需要服务进程注册。", "The device manifest declares HAL instances to VINTF. The running service must also register."]}
      ],
      [["运行时", "Runtime"],
        {id: "client",title: "Framework",sub: ["获取接口代理", "Obtain a proxy"],detail: ["平台客户端按接口与实例名查询服务目录，使用生成的接口代理。", "A platform client looks up the interface and instance and uses a generated proxy."]},
        {id: "impl",title: "AIDL HAL",sub: ["厂商服务处理请求", "Vendor service handles calls"],detail: ["服务端解码参数并调用设备实现。它可以访问驱动，也可以协调固件或其他组件。", "The service decodes arguments and invokes device code. It may use a driver or coordinate firmware."]}
      ]
    ],
    edges: [
      {from: "matrix",to: "manifest",kind: "relation",title: ["VINTF 匹配", "VINTF match"],detail: ["兼容性检查比对要求与供给，判断框架和设备软件能否组合。", "Compatibility checks compare requirements against provided capabilities for a framework and device pair."]},
      {from: "matrix",to: "client",kind: "relation",title: ["接口要求", "Requirements"],detail: ["框架代码使用的接口要符合已声明的兼容性要求。", "The framework client relies on an interface covered by compatibility requirements."]},
      {from: "manifest",to: "impl",kind: "relation",title: ["实例声明", "Instance"],detail: ["清单给出实例身份。运行时可达性还取决于启动、注册与权限。", "The manifest names an instance. Startup, registration and permissions determine runtime access."]},
      {from: "client",to: "impl",kind: "control",title: ["Binder 请求", "Binder call"],detail: ["代理通过 Binder 发送方法编号与序列化参数，由厂商服务分发。", "The proxy sends a method code and marshalled parameters via Binder for vendor dispatch."]},
      {from: "impl",to: "client",kind: "reply",title: ["状态或结果", "Status or result"],detail: ["同步方法通过 Binder 回复状态或返回对象。连续大数据可另用共享缓冲。", "A synchronous method replies with status or an object. Streaming payloads can use separate shared buffers."]}
    ],
    notes: [
      [["声明了，为什么还要注册？", "Why register a declared instance?"],["VINTF 描述设备承诺提供什么。服务进程启动后把实际 Binder 对象交给 servicemanager，客户端才能取得可调用的引用。", "VINTF describes what the device promises. The running service publishes its Binder object to servicemanager so clients can obtain a callable reference."]],
      [["接口升级", "Interface evolution"],["跨分区接口采用稳定 AIDL 时要管理冻结版本及兼容性。接口实现仍可按硬件变化。", "Stable cross-partition AIDL requires frozen versions and compatibility management. Implementations can vary by hardware."]],
      [["Android 版本", "Android versions"],["Android 8 的 Treble 明确了框架与厂商边界。Android 10 弃用 HIDL，11 引入 AIDL HAL 支持，各子系统分步迁移。", "Treble defined the framework/vendor boundary in 8. HIDL was deprecated in 10. Android 11 introduced AIDL HAL support, with migrations per subsystem."]],
      [["设备形态", "Device forms"],["车载 VHAL 暴露车辆属性。相机 HAL 暴露拍摄能力。设备清单会随所需硬件和产品能力变化。", "Automotive VHAL exposes vehicle properties. Camera HAL exposes capture capabilities. Device manifests follow product requirements and hardware."]]
    ]
  },
  kernel: {
    title: ["通用内核如何接上板级驱动？", "How does a generic kernel work with board drivers?"],
    summary: ["以 GKI 设备上的模块化输入驱动为例。先看模块依赖，再从右下角跟踪一次触摸。", "A modular input driver on a GKI device. Start at the lower right to trace a touch event."],
    refs: ["gki", "kmi", "input", "cameraDevice"],
    rows: [
      [["用户空间", "User space"],
        {id: "reader",title: "EventHub",sub: ["读取输入事件", "Read input events"],detail: ["EventHub 打开输入设备节点，从内核读取 Linux 输入事件。", "EventHub opens input device nodes and reads Linux input events."]},
        {id: "input",title: "InputReader",sub: ["解析触摸信息", "Interpret touches"],detail: ["InputReader 根据设备类型、轴和映射配置生成 Android 输入事件。", "InputReader interprets axes and device configuration to produce Android input events."]}
      ],
      [["内核", "Kernel"],
        {id: "core",title: ["GKI · 输入子系统", "GKI · input core"],sub: ["evdev 设备接口", "evdev interface"],detail: ["通用内核的输入框架将驱动报告的事件提供给 evdev 等处理程序。", "The common kernel input core supplies events to handlers such as evdev."]},
        {id: "driver",title: ["厂商驱动模块", "Vendor module"],sub: ["通过 KMI 使用内核符号", "Use exported KMI symbols"],detail: ["本例触摸控制器驱动以模块加载，通过稳定范围内的内核符号注册输入设备并上报事件。", "This example loads a touch controller driver as a module using supported kernel symbols to register a device and report input."]}
      ]
    ],
    edges: [
      {from: "driver",to: "core",kind: "data",title: ["输入事件", "Input events"],detail: ["驱动上报触点坐标和同步事件，输入子系统按设备分发。", "The driver reports contact coordinates and synchronization events to the input core."]},
      {from: "core",to: "reader",kind: "data",title: ["evdev 读取", "evdev read"],detail: ["用户空间从设备文件读取 input_event 记录。", "Userspace reads input_event records from a device file."]},
      {from: "reader",to: "input",kind: "data",title: ["原始事件", "Raw events"],detail: ["框架输入读取逻辑取走按设备区分的事件批次。", "Input processing receives raw events identified by device."]}
    ],
    notes: [
      [["KMI 约束什么？", "What does the KMI cover?"],["内核模块接口限定厂商模块可以依赖的内核符号及相应类型。图中输入事件是运行时数据，KMI 描述模块和内核如何保持二进制兼容。", "The Kernel Module Interface defines kernel symbols and types available to vendor modules. The event stream is runtime data. KMI governs binary compatibility."]],
      [["升级内核", "Kernel updates"],["稳定性有分支范围，不能把为一个内核分支编译的模块直接假定为跨版本可用。", "Stability is branch-specific. A module built for one branch needs separate compatibility checks on another."]],
      [["Android 版本", "Android versions"],["从 Android 12 起，首发且使用 5.10 或更高内核的设备须采用 GKI。核对设备还要看首发版本和内核分支。", "Starting with Android 12, devices launching with kernel 5.10 or higher must ship GKI. Check launch version and kernel branch."]],
      [["设备形态", "Device forms"],["板载触控器与外接 USB 相机需要不同的驱动和用户态接口。GKI 允许产品把硬件差异留在模块中。", "An integrated touch controller and a USB camera require different drivers and userspace interfaces. GKI allows product-specific support in modules."]]
    ]
  },
  trackBuffer: {
    title: ["write() 返回时，声音到哪了？", "How far did the samples get when write() returned?"],
    summary: ["普通流式播放中，左侧交接样本，右侧共享读写位置。这个缓冲位于应用与音频服务之间。", "For streaming playback the left side transfers frames. The right side tracks positions shared by the app and audio service."],
    refs: ["track", "buf", "libaudio", "inputstream"],
    rows: [
      [["应用端", "App"],
        {id: "client",title: "AudioTrack",sub: ["写入可用区间", "Fill available frames"],detail: ["原生客户端通过 obtainBuffer 取得连续空间，复制一段 PCM，再用 releaseBuffer 提交。一次写入可能分为几段。", "The native client obtains a contiguous span, copies PCM and releases it. One write can take several spans."],refs: ["track"]},
        {id: "rear",title: "mRear",sub: ["写端发布位置", "Published write position"],detail: ["写端把已提交的末尾位置写入共享控制块。读取端由此知道哪些帧可以安全读取。", "The client publishes the end of committed data in the shared control block so the reader can see available frames."],refs: ["buf"]}
      ],
      [["服务端", "Service"],
        {id: "mix",title: "AudioFlinger",sub: ["消费音轨缓冲", "Consume track frames"],detail: ["普通混音线程从各条就绪音轨取帧并混音。读完一段后，服务端释放这部分缓冲，设备可能仍在播放更早的样本。", "The normal mixer takes frames from ready tracks. It releases consumed spans while older samples may still be playing on the device."],refs: ["buf", "inputstream"]},
        {id: "front",title: "mFront",sub: ["读端释放位置", "Released read position"],detail: ["该位置记录音轨中已经消费到哪里。硬件的播放时间戳还需从输出路径获得。", "This tracks consumption at the track boundary. Hardware presentation timestamps come from further downstream."],refs: ["buf"]}
      ]
    ],
    edges: [
      {from: "client",to: "rear",kind: "control",title: ["提交位置", "Commit"],detail: ["提交时更新 mRear，使新数据对读端可见。", "Updating mRear on release publishes new frames to the reader."]},
      {from: "client",to: "mix",kind: "data",title: ["共享 PCM 帧", "Shared PCM"],detail: ["服务端从同一块音轨内存读样本。应用每次写入无需再以 Binder 事务搬运这些帧。", "The server reads the same shared track memory. Each write can publish samples without sending those frames in a Binder transaction."]},
      {from: "mix",to: "front",kind: "reply",title: ["释放区间", "Release"],detail: ["读完的空间可以重复使用。服务端在满足唤醒条件时通知等待者。", "Consumed space can be reused. The server wakes waiters when wake conditions are met."]},
      {from: "front",to: "rear",kind: "relation",title: ["计算占用量", "Occupancy"],detail: ["正常运行时，用写位置减读位置得到已提交且未消费的帧数。环形地址还要处理回绕。", "During normal playback the write position minus the read position gives queued frames. Addressing handles wraparound separately."]}
    ]
  },
  routePath: {
    title: ["从扬声器切到耳机，谁决定去向？", "Who selects the output when a headset connects?"],
    summary: ["以媒体播放为例。上排查询输出，下排决定并应用连接。设备变化时，系统会重新评估路由。", "In media playback the top row queries an output. The bottom row selects and applies a route. A device change triggers reassessment."],
    refs: ["flinger", "aps", "apm", "policy", "device", "aidlpatch", "halfmq", "track"],
    flow: false,
    rows: [
      [["创建音轨", "New track"],
        {id: "flinger",title: "AudioFlinger",sub: ["请求匹配的输出", "Request an output"],detail: ["创建音轨时，AudioFlinger 经 AudioSystem 查询匹配用途、格式和输出标志的输出句柄。已有输出有时可以复用。", "When creating a track, AudioFlinger queries AudioSystem for a compatible output handle using attributes, format and flags. An existing output can be reused."],refs: ["flinger"]},
        {id: "aps",title: "AudioPolicyService",sub: ["接收策略请求", "Policy service entry"],detail: ["在服务入口检查请求与调用身份，协调访问策略管理器。设备连接事件也能触发策略重评。", "The service checks requests and caller identity and coordinates access to the policy manager. A connection event can also trigger reevaluation."],refs: ["aps"]}
      ],
      [["设备选路", "Routing"],
        {id: "patch",title: "Audio patch",sub: ["连接端口配置", "Connect port configs"],detail: ["在 AIDL 示例中，框架与 HAL 通过端口配置和 patch 描述源、接收端之间的连接。它可以随路由变化而更新。", "The framework and AIDL HAL use port configurations and a patch to express a connection between sources and sinks. Routing changes may update it."],refs: ["halfmq", "aidlpatch"]},
        {id: "manager",title: "AudioPolicyManager",sub: ["选输出与设备", "Select output and device"],detail: ["依据音频属性、可用设备、策略和输出能力选择路径。接入耳机只改变可选集合，实际选择还受用途和策略限制。", "Selection uses audio attributes, available devices, policy and output capabilities. A new headset is a candidate subject to use and policy."],refs: ["apm", "policy"]}
      ]
    ],
    edges: [
      {from: "flinger",to: "aps",kind: "control",title: ["查询输出", "Query output"],detail: ["createTrack 通过 AudioSystem 发起 getOutputForAttr 请求，携带用途等条件。", "createTrack calls getOutputForAttr through AudioSystem with usage and other constraints."],refs: ["flinger"]},
      {from: "aps",to: "flinger",kind: "reply",title: ["输出句柄", "Output handle"],detail: ["成功后返回的句柄让服务端定位输出线程。路由变化时还可能需要重新创建音轨。", "The returned handle identifies an output thread. Some route changes can require track recreation."],refs: ["flinger", "track"]},
      {from: "aps",to: "manager",kind: "control",title: ["评估策略", "Evaluate policy"],detail: ["服务把有效请求交给策略管理器，设备连接状态变化也可引起重新选路。", "The service passes validated requests to the manager. A change in device availability can also cause rerouting."]},
      {from: "manager",to: "patch",kind: "control",title: ["应用路由", "Apply route"],detail: ["输出设备发生变化时，策略侧通过客户端接口请 AudioFlinger 更新连接，必要时调用 HAL。", "For a changed output device the policy side requests a patch update through its client interface to AudioFlinger and the HAL when needed."],refs: ["apm"]},
      {from: "flinger",to: "patch",kind: "control",title: ["建立或更新连接", "Create or update"],detail: ["打开输出流和端口间的连接有各自的生命周期。设备切换不要求应用每次重新调用 play()。", "Output streams and port connections have separate lifetimes. An app need not call play() again on every route change."]}
    ]
  },
  capture: {
    title: ["录音时，样本朝哪个方向走？", "Which way do samples travel during recording?"],
    summary: ["以获得录音权限的普通麦克风录音为例，从左下角沿绿色箭头读到应用。", "Follow ordinary microphone capture with permission granted, starting at the lower left."],
    refs: ["record", "mic", "routing", "inputstream"],
    rows: [
      [["系统与应用", "System & app"],
        {id: "app",title: "AudioRecord",sub: ["应用取走样本", "Read captured samples"],detail: ["应用配置音源和格式，调用 startRecording() 开始采集，循环 read() 并处理实际返回的样本数。", "The app sets a source and format, starts recording and calls read() in a loop, handling the actual amount returned."],refs: ["record"]},
        {id: "thread",title: "RecordThread",sub: ["服务端分发", "Distribute input"],detail: ["普通录音线程读取输入流，并按各录音轨的配置分发，必要时进行格式转换。", "The ordinary recording thread reads an input stream and distributes data to record tracks, converting formats as needed."],refs: ["inputstream"]}
      ],
      [["采集端", "Capture"],
        {id: "mic",title: ["麦克风与前端", "Microphone"],sub: ["采集并数字化", "Capture and digitize"],detail: ["内置麦克风及采集电路把声音转换为数字样本，具体处理和通道数取决于硬件。", "The microphone and front end produce digital samples. Hardware determines channel count and processing."]},
        {id: "hal",title: ["输入 HAL", "Input HAL"],sub: ["读取设备输入", "Read device input"],detail: ["输入流把设备端的音频提供给框架。不同的输入设备可有不同的底层驱动。", "An input stream provides device audio to the framework. Different devices may use different drivers."]}
      ]
    ],
    edges: [
      {from: "mic",to: "hal",kind: "data",title: ["采集样本", "Input samples"],detail: ["在本例中，硬件通过采集驱动和厂商后端提供样本。", "In this example capture drivers and the vendor backend supply hardware samples."]},
      {from: "hal",to: "thread",kind: "data",title: ["输入流", "Input stream"],detail: ["系统通过输入流接口读取录音数据，具体传输方式与 HAL 接口有关。", "The system reads captured data through the input stream interface. Transport depends on the HAL."]},
      {from: "thread",to: "app",kind: "data",title: ["录音缓冲", "Record buffer"],detail: ["应用要及时读走样本，避免缓冲空间耗尽而丢帧。", "The app should read promptly to avoid losing frames when the buffer fills up."]},
      {from: "app",to: "thread",kind: "control",title: ["启动采集", "Start capture"],detail: ["系统还检查录音权限和并发政策。即使录音在运行，也可能因另一音源优先而收到静音。", "Permission and concurrency policy apply. A running recorder can receive silence if another capture has priority."],refs: ["mic", "record"]}
    ]
  },
  graphics: {
    title: ["一帧画面怎样出现在屏幕上？", "How does a frame reach the display?"],
    summary: ["沿一个 Surface 的缓冲看，先交接画面，再决定如何合成图层。", "Follow one Surface buffer through handoff and layer composition."],
    refs: ["graphics", "queue", "surface", "hwc", "fences", "disp"],
    rows: [
      [["生产端", "Producer"],
        {id: "app",title: ["应用渲染器", "App renderer"],sub: ["绘制窗口内容", "Draw window content"],detail: ["渲染器向 Surface 申请可写的图形缓冲，绘制完成后连同同步信息一起提交。", "A renderer requests a writable graphics buffer from a Surface and submits its work with synchronization information."]},
        {id: "queue",title: "BufferQueue",sub: ["管理缓冲槽", "Manage buffer slots"],detail: ["生产者取出空闲缓冲并排队提交，消费者获取后再释放。Gralloc 按尺寸、格式与用途分配底层内存。", "A producer dequeues and queues buffers. A consumer acquires and releases them. Gralloc allocates memory using size, format and usage."],refs: ["queue"]}
      ],
      [["合成与显示", "Display"],
        {id: "hwc",title: "Hardware Composer",sub: ["评估显示硬件能力", "Assess display capabilities"],detail: ["HWC 评估当前图层组合，确定哪些可以由显示硬件合成，哪些需要客户端先合成。", "HWC evaluates which layers display hardware can compose and which require prior client composition."],refs: ["hwc"]},
        {id: "sf",title: "SurfaceFlinger",sub: ["汇总可见图层", "Collect visible layers"],detail: ["系统合成服务结合缓冲、位置、裁剪和层级，协调各显示屏的最终合成。", "This system compositor combines buffers with position, crop and ordering information for each display."],refs: ["surface"]}
      ]
    ],
    edges: [
      {from: "app",to: "queue",kind: "data",title: ["提交缓冲", "Queue buffer"],detail: ["queueBuffer 提交已绘制缓冲的引用及栅栏。消费者等写入完成后再读。", "queueBuffer submits a buffer reference with a fence. The consumer waits for writes to finish before reading."]},
      {from: "queue",to: "app",kind: "reply",title: ["复用", "Reuse"],detail: ["dequeueBuffer 交给生产者一个可用槽，写入前须遵守释放栅栏。", "dequeueBuffer returns a slot. The producer must respect its release fence before writing."]},
      {from: "queue",to: "sf",kind: "data",title: ["交接图层缓冲", "Layer buffer"],detail: ["图中合并了缓冲消费者和图层提交过程。图形缓冲可通过句柄共享，移交时可避免复制整帧。", "This view groups buffer consumption and layer submission. Shared graphics handles can avoid a full-frame copy."]},
      {from: "sf",to: "hwc",kind: "control",title: ["提交图层", "Validate"],detail: ["SurfaceFlinger 把图层交给 HWC 评估，根据结果完成客户端合成，再提交显示。", "SurfaceFlinger asks HWC to validate layers, performs required client composition and presents the result."]},
      {from: "hwc",to: "sf",kind: "reply",title: ["合成选择", "Composition type"],detail: ["硬件平面不足、缩放和混合能力等限制都可能改变合成选择。", "Plane availability, scaling and blending constraints can change the composition plan."]}
    ],
    notes: [
      [["为什么同一块内存能反复用？", "Why can a buffer be reused?"],["队列管理谁持有缓冲，栅栏表示前一项读写何时完成。拿到句柄时仍可能需要等待，提前覆盖会破坏上一帧。", "The queue tracks ownership. A fence signals when preceding work is complete. Having a handle alone may still require waiting before overwriting a frame."]],
      [["合成方式", "Composition"],["设备合成利用显示硬件处理图层。客户端合成通常用 GPU 先生成合成目标，二者可以出现在同一帧。", "Device composition uses display hardware. Client composition typically uses a GPU to prepare a target. Both can contribute to a frame."]],
      [["Android 版本", "Android versions"],["Android 10 增加 ASurfaceControl 接口，原生客户端可以随事务提交缓冲和图层属性。图中概括缓冲交接关系。", "Android 10 added ASurfaceControl. Native clients can submit buffers and layer properties in transactions. The diagram abstracts that handoff."]],
      [["设备形态", "Device forms"],["手机可只连接一个内屏。多屏设备要看每块屏幕的图层集合和显示能力，外接屏可镜像或独立显示。", "A phone can use one built-in display. Multi-display devices have per-display layer sets and capabilities. An external display can mirror or show independent content."]]
    ]
  },
  camera: {
    title: ["拍一帧，为什么会有两种结果？", "Why can one exposure have two outputs?"],
    summary: ["左侧传拍摄设置，右侧区分图像和结果参数。图中假设会话同时配置了预览与取图目标。", "Capture settings travel down the left. Separate image buffers from metadata on the right. The example configures both preview and image targets."],
    refs: ["cam2", "camhal", "camver", "cameraDevice", "graphics", "imageReader", "legacyCamera", "isp"],
    rows: [
      [["应用", "App"],
        {id: "req",title: "Camera2",sub: ["设置参数与目标", "Settings and targets"],detail: ["应用在会话支持的输出中选择目标 Surface，创建 CaptureRequest。预览常使用重复请求。", "The app builds a CaptureRequest targeting configured Surfaces. Preview commonly uses repeating requests."],refs: ["cam2"]},
        {id: "result",title: ["预览与取图", "Preview and images"],sub: "Surface / ImageReader",detail: ["预览可交给显示管线。应用若需要访问图像，可从 ImageReader 获取，用完及时关闭。", "A preview Surface feeds display. Apps can acquire images from ImageReader and should close them promptly."],refs: ["cam2", "imageReader"]}
      ],
      [["系统服务", "Service"],
        {id: "service",title: "CameraService",sub: ["协调设备与会话", "Coordinate sessions"],detail: ["相机服务协调客户端使用相机，按已配置的流把拍摄任务交给设备会话。", "The camera service coordinates clients and submits work to the device session using configured streams."]},
        {id: "out",title: ["输出流", "Output streams"],sub: ["按目标交付缓冲", "Deliver by target"],detail: ["不同流可以有不同的格式和大小。缓冲何时分配和交给 HAL 取决于缓冲管理方式。", "Streams can differ in size and format. Buffer management determines when buffers reach the HAL."]}
      ],
      [["设备", "Device"],
        {id: "hal",title: "Camera HAL",sub: ["接收拍摄请求", "Accept capture requests"],detail: ["设备实现把请求变成硬件设置，按帧号回报结果。多个请求可以同时在管线中。", "The implementation turns requests into hardware settings and reports results by frame number. Multiple requests can be in flight."]},
        {id: "isp",title: ["传感器与 ISP", "Sensor and ISP"],sub: ["曝光、读出、处理", "Expose, read and process"],detail: ["图像信号处理器可做去马赛克、降噪和颜色处理。实际步骤取决于硬件、目标格式与模式。", "An image signal processor can demosaic, reduce noise and process color. Steps depend on hardware, format and mode."]}
      ]
    ],
    edges: [
      {from: "req",to: "service",kind: "control",title: ["提交请求", "Capture"],detail: ["一次请求可选择一个或多个已配置的输出目标。", "A request may select one or more configured targets."]},
      {from: "service",to: "req",kind: "reply",title: ["结果参数", "Metadata"],detail: ["CaptureResult 记录实际使用的曝光时间等信息，结果还可能分批到达。", "CaptureResult reports settings such as actual exposure time. Metadata can arrive in parts."]},
      {from: "service",to: "hal",kind: "control",title: ["设置与流", "Settings"],detail: ["服务端把请求和对应输出流交给 HAL，设备处理后返回结果和缓冲。", "The service sends settings and output stream information to the HAL. The device returns results and buffers."]},
      {from: "hal",to: "service",kind: "reply",title: ["帧号与状态", "Frame status"],detail: ["帧号关联请求及返回结果。图像可用时机与结果回调时机可能不同。", "The frame number associates a request with its results. Image availability and result callbacks can differ in time."]},
      {from: "hal",to: "isp",kind: "control",title: ["配置采集", "Set capture"],detail: ["HAL 经厂商后端控制传感器和处理管线。", "The HAL configures the sensor and processing pipeline via the vendor backend."]},
      {from: "isp",to: "out",kind: "data",title: ["填充缓冲", "Fill buffer"],detail: ["经过处理的像素写入输出缓冲，经 HAL 和相机框架归还目标流。", "Processed pixels fill output buffers returned through the HAL and framework to the target stream."]},
      {from: "out",to: "result",kind: "data",title: ["交付图像", "Deliver image"],detail: ["目标各自消费缓冲。预览和拍照可用的组合受设备流配置限制。", "Each target consumes its buffers. The device limits supported combinations of preview and still outputs."]}
    ],
    notes: [
      [["预览正常，为什么取图会停？", "Why can image acquisition stall?"],["如果应用一直持有已取出的图像，空闲缓冲会逐渐耗尽。先检查 Image 是否及时关闭，再检查流组合和相机错误。", "Holding acquired images exhausts free buffers. Check that each Image is closed promptly, then inspect stream combinations and camera errors."]],
      [["从图像到屏幕", "From image to display"],["预览 Surface 消费图像后，画面还要经过图层合成和显示。拍摄结果回调本身无法证明屏幕已经显示这一帧。", "Preview still requires composition and display. A capture callback alone cannot confirm that the frame appeared on screen."]],
      [["Android 版本", "Android versions"],["Android 5.0 引入 Camera2 并弃用旧 Camera API。Android 13 起相机 HAL 支持 AIDL。应用接口和厂商接口分别演进。", "Android 5.0 introduced Camera2 and deprecated the original Camera API. Android 13 added AIDL camera HAL support. App and vendor interfaces evolve separately."]],
      [["设备形态", "Device forms"],["内置模组可能使用片上 ISP。接入外置 USB 摄像头时，设备可经 UVC 驱动和外置相机提供程序接入，能力以枚举结果为准。", "An internal module can use an on-chip ISP. An external USB camera can use a UVC driver and external camera provider. Check advertised capabilities."]]
    ]
  }
};
