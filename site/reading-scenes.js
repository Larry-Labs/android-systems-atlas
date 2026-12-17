import { foundationScenes } from './foundation-scenes.js?v=1c338889b143';

export const scenes = {
  ...foundationScenes,
  process: {
    title: ["谁启动进程，谁发布服务？", "Who starts processes and publishes services?"],
    summary: ["从右上角的 init 出发，沿两条启动路径找到服务所在的进程。两边的服务都能向 servicemanager 注册。", "Start at init in the upper right and follow both paths. Both branches publish services to servicemanager."],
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
    title: ["跨进程查询任务状态，结果怎么回来？", "How does a task status query cross processes and return?"],
    summary: ["假设应用已通过 bindService() 连接另一个进程的服务，拿到 AIDL 接口。左侧查询任务 42，右侧回复“已完成”。这是一次同步 Binder 调用示例。", "Suppose an app has bound to a remote service via bindService() and obtained its AIDL interface. In this synchronous Binder example, the client on the left asks about task 42. The service on the right replies “Complete”."],
    refs: ["binder", "thread", "service", "manager", "aidl", "parcel", "carhal"],
    flow: false,
    rows: [
      [["用户空间", "User space"],
        {id: "caller",title: ["调用代码", "Caller"],sub: ["客户端 · 查询任务 42", "Client · query task 42"],refs: ["binder"],detail: ["客户端从接口方法进入代理。同步调用会占用发起调用的线程，慢服务可能拖住界面。", "The caller enters through an interface method. A synchronous call blocks its thread, so a slow service can stall the UI."]},
        {id: "impl",title: ["服务实现", "Service method"],sub: ["服务端 · 查到已完成", "Server · task complete"],refs: ["thread"],detail: ["服务进程在接收线程执行方法，访问本地对象或继续调用别的服务。多线程访问共享状态需要同步。", "The receiving thread runs the method and may make further calls. Shared state requires synchronization."]}
      ],
      [["接口两端", "Endpoints"],
        {id: "proxy",title: "Proxy",sub: ["客户端进程 · 编码", "Client process · marshal"],refs: ["binder", "parcel"],detail: ["AIDL 生成的代理把参数写入 Parcel，并使用目标引用及事务码发起调用。", "The generated proxy writes arguments into a Parcel and issues the call using the target reference and transaction code."]},
        {id: "stub",title: "Stub",sub: ["服务进程 · 分发", "Service process · dispatch"],refs: ["binder", "aidl"],detail: ["服务侧的 Stub 根据事务码读出参数并调用实现，再编码同步结果。", "The service stub dispatches by transaction code, unpacks arguments and encodes the result."]}
      ],
      [["内核传输", "Kernel"],
        {id: "send",title: ["Binder 驱动", "Binder driver"],sub: ["识别目标对象", "Resolve the target"],refs: ["binder"],detail: ["驱动在调用进程的引用表中解析目标。左右两格展示同一驱动的两项工作。", "The driver resolves the target in the caller's reference table. Both boxes describe work by the same driver."]},
        {id: "receive",title: ["事务投递", "Delivery"],sub: ["目标进程的接收缓冲", "Target receive buffer"],refs: ["binder"],detail: ["驱动复制事务数据到目标可访问的缓冲，并让接收线程处理请求。", "The driver copies transaction data into a buffer accessible to the target and arranges for a receiving thread to handle it."]}
      ]
    ],
    edges: [
      {from: "caller",to: "proxy",kind: "control",title: ["接口方法", "Method"],refs: ["binder"],detail: ["同进程方法调用进入代理，参数仍是调用方的本地值。", "A local method call enters the proxy with the caller’s local values."]},
      {from: "proxy",to: "send",kind: "control",title: ["提交事务", "Transact"],refs: ["binder", "parcel"],detail: ["代理通过 Binder 运行库提交目标引用、方法编号和序列化参数。", "The runtime submits the target reference, method code and marshalled arguments."]},
      {from: "send",to: "receive",kind: "control",title: ["任务编号 42", "Task ID 42"],refs: ["binder"],detail: ["驱动定位目标并复制事务内容。传递文件描述符时，接收方获得的是相应的描述符。", "The driver routes and copies the transaction. A transferred file descriptor becomes a descriptor in the receiving process."]},
      {from: "receive",to: "stub",kind: "control",title: ["唤醒并分发", "Dispatch"],refs: ["binder"],detail: ["接收线程在用户态读出事务并进入 Stub。", "A receiving thread reads the transaction in userspace and dispatches it to the stub."]},
      {from: "stub",to: "impl",kind: "control",title: ["调用实现", "Invoke"],refs: ["aidl"],detail: ["Stub 解码参数并在服务进程内调用具体方法。", "The stub decodes parameters and invokes the method locally in the service."]},
      {from: "impl",to: "stub",kind: "reply",title: ["已完成", "Complete"],refs: ["aidl"],detail: ["方法的结果先回到服务端的接口代码。", "The method returns to the service-side interface code."]},
      {from: "stub",to: "receive",kind: "reply",title: ["写回复", "Reply"],refs: ["binder"],detail: ["同步方法把结果编码为回复事务交回驱动。", "For a synchronous method, the stub serializes a reply transaction for the driver."]},
      {from: "receive",to: "send",kind: "reply",title: ["交还结果", "Route reply"],refs: ["binder"],detail: ["驱动把回复路由到等待本次调用的线程。", "The driver routes this reply to the waiting caller thread."]},
      {from: "send",to: "proxy",kind: "reply",title: ["唤醒调用者", "Wake caller"],refs: ["binder", "thread"],detail: ["调用线程恢复，运行库取回回复缓冲。", "The calling thread resumes and the runtime receives the reply buffer."]},
      {from: "proxy",to: "caller",kind: "reply",title: ["解码结果", "Decode"],refs: ["binder"],detail: ["代理读出返回值或异常，调用方继续执行。", "The proxy decodes the result or exception and the caller continues."]}
    ],
    notes: [
      [["三种返回值，各能证明什么？", "What did each call return?"],["查找服务得到 Binder 引用。查询任务得到这一次的状态。单向提交取消请求时，调用方没有收到业务结果。", "Lookup gives the client a Binder reference. A query returns the current task status. A one-way cancellation request carries no result back to the caller."]],
      [["等待发生在哪里？", "Who waits?"],["同步查询让发起调用的线程等到回复或错误。其他线程仍可运行，慢调用发生在主线程时会拖住界面。", "The thread making a synchronous query waits for a reply or an error. Other threads can run. A slow call on the main thread can stall the UI."]],
      [["后续怎么确认？", "How can I confirm?"],["如果接口提供状态查询，可以稍后再查任务 42。若接口约定了回调，服务也可以另发一次 Binder 调用通知客户端。", "Query task 42 again later if the interface supports it. With a registered callback the service can send a separate Binder call to notify the client."]],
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
        {id: "caller",title: ["桌面", "Launcher"],sub: ["启动目标 Activity", "Launch an activity"],refs: ["activity"],detail: ["桌面根据选中的入口构造 Intent，交给系统解析目标和启动条件。", "The launcher builds an Intent for the selected entry and asks Android to resolve and start it."]},
        {id: "app",title: ["应用主线程", "App main thread"],sub: ["初始化并绘制首帧", "Initialize and draw"],refs: ["attach"],detail: ["新进程向系统报到后接收应用绑定和 Activity 启动任务，执行生命周期回调并请求绘制。", "After attaching, the process receives application binding and activity launch work. Lifecycle callbacks prepare the first frame."]}
      ],
      ["system_server",
        {id: "task",title: ["任务管理 · ATMS", "Task manager · ATMS"],sub: ["选择任务和目标页面", "Select task and activity"],refs: ["atms"],detail: ["ActivityTaskManagerService 负责 Activity 与任务。ActivityTaskSupervisor 检查承载目标的进程是否可用。", "ActivityTaskManagerService manages activities and tasks. ActivityTaskSupervisor checks whether a process is ready."]},
        {id: "process",title: ["进程管理 · AMS", "Process manager · AMS"],sub: ["分配应用进程", "Arrange app startup"],refs: ["proc"],detail: ["ActivityManagerService 与 ProcessList 管理应用进程记录，并协调新进程启动和绑定。", "ActivityManagerService and ProcessList track processes and coordinate startup and binding."]}
      ],
      [["派生", "Fork"],
        {id: "zyg",title: "Zygote",sub: ["已有运行环境", "Preloaded runtime"],refs: ["boot"],detail: ["在这条常见路径中，Zygote 等待进程请求，派生并配置应用进程。", "In this path Zygote accepts a process request, forks and specializes the child."]},
        {id: "child",title: ["应用进程", "App process"],sub: ["新身份与应用入口", "App identity and entry"],refs: ["proc", "boot"],detail: ["子进程以应用身份进入应用运行环境。这里和右上角描述同一个进程。", "The child enters the runtime under the app identity. The upper-right box shows its main thread."]}
      ]
    ],
    edges: [
      {from: "caller",to: "task",kind: "control",title: ["启动请求", "Launch request"],refs: ["atms"],detail: ["框架经 Binder 传递 Intent 及调用上下文，系统决定如何启动。", "The framework sends the Intent and caller context over Binder for the system to evaluate."]},
      {from: "task",to: "process",kind: "control",title: ["请求进程", "Request process"],detail: ["目标进程不存在时，任务管理侧异步请求创建进程，避免在原调用栈内等待创建。", "If no target process exists, the task side requests process startup asynchronously."],refs: ["atms", "proc"]},
      {from: "process",to: "zyg",kind: "control",title: ["启动参数", "Startup args"],detail: ["进程管理侧通过 Zygote 套接字发送进程启动参数。图示按需派生的路径。", "The process manager sends launch arguments over a Zygote socket for on-demand spawning."],refs: ["proc", "boot"]},
      {from: "zyg",to: "child",kind: "control",title: ["fork 与特化", "Fork and specialize"],refs: ["boot"],detail: ["Zygote 通过 fork 创建子进程并配置身份和运行参数。", "Zygote forks a child and configures its credentials and runtime arguments."]},
      {from: "process",to: "app",kind: "control",title: ["绑定应用", "Bind app"],refs: ["attach"],detail: ["进程可用后，系统把绑定工作交给应用线程，随后调度 Activity。", "Once attached, the system schedules binding and then activity launch in the app."]},
      {from: "child",to: "process",kind: "reply",title: ["进程报到", "Attach"],refs: ["attach"],detail: ["新进程的应用线程向系统提供 Binder 接口，供后续调度。", "The app thread attaches its Binder interface to the system for subsequent scheduling."]}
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
        {id: "dex",title: "DEX",sub: ["方法字节码", "Method bytecode"],refs: ["art"],detail: ["DEX 文件保存运行时可识别的类和方法。运行时可直接解释方法或使用已有编译结果。", "DEX stores classes and methods that ART can interpret or execute using compiled code."]},
        {id: "art",title: "ART",sub: ["解释执行与计数", "Interpret and count"],refs: ["art"],detail: ["ART 执行方法，记录调用和热点信息，并在适当条件下触发编译。", "ART executes methods and collects runtime information to guide compilation."]}
      ],
      [["运行时", "Runtime"],
        {id: "cache",title: ["代码缓存", "Code cache"],sub: ["本进程内的机器码", "Process-local machine code"],refs: ["jit"],detail: ["JIT 生成的机器码可在当前进程复用。进程结束会丢失这份内存缓存。", "Machine code produced by JIT is reused in the running process. The in-memory cache dies with it."]},
        {id: "jit",title: "JIT",sub: ["编译热点方法", "Compile hot methods"],refs: ["jit"],detail: ["即时编译器根据运行时信息把选中的方法编译为目标处理器指令。", "The just-in-time compiler uses runtime information to generate native instructions for selected methods."]}
      ]
    ],
    edges: [
      {from: "dex",to: "art",kind: "data",title: ["读取字节码", "Read bytecode"],refs: ["art"],detail: ["运行时从加载的 DEX 获取目标方法的指令。", "The runtime reads method instructions from the loaded DEX file."]},
      {from: "art",to: "jit",kind: "control",title: ["请求编译", "Compile"],refs: ["jit"],detail: ["热点达到运行时条件时，ART 可调度即时编译。触发条件依版本和配置而定。", "ART can schedule compilation when a method becomes hot. Thresholds depend on runtime policy."]},
      {from: "jit",to: "cache",kind: "data",title: ["写入机器码", "Store code"],refs: ["jit"],detail: ["编译结果进入当前进程的代码缓存，后续调用可复用。", "Compiled instructions enter the process code cache for subsequent calls."]},
      {from: "cache",to: "dex",kind: "relation",title: ["对应方法", "Same method"],refs: ["jit"],detail: ["缓存里的机器码与 DEX 中的同一方法相对应。原始 DEX 仍可用于其他执行方式。", "Cached instructions correspond to the original DEX method. The DEX remains available for other execution modes."]}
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
        {id: "matrix",title: ["框架兼容性矩阵", "Framework matrix"],sub: ["需要哪些接口", "Required interfaces"],refs: ["vintf"],detail: ["框架兼容性矩阵列出可接受的 HAL 版本与实例要求。", "The framework compatibility matrix lists acceptable HAL versions and required instances."]},
        {id: "manifest",title: ["设备清单", "Device manifest"],sub: ["提供哪些实例", "Provided instances"],refs: ["vintf"],detail: ["设备清单向 VINTF 声明设备提供的 HAL 和实例。实际运行时还需要服务进程注册。", "The device manifest declares HAL instances to VINTF. The running service must also register."]}
      ],
      [["运行时", "Runtime"],
        {id: "client",title: "Framework",sub: ["获取接口代理", "Obtain a proxy"],refs: ["hal"],detail: ["平台客户端按接口与实例名查询服务目录，使用生成的接口代理。", "A platform client looks up the interface and instance and uses a generated proxy."]},
        {id: "impl",title: "AIDL HAL",sub: ["厂商服务处理请求", "Vendor service handles calls"],refs: ["hal"],detail: ["服务端解码参数并调用设备实现。它可以访问驱动，也可以协调固件或其他组件。", "The service decodes arguments and invokes device code. It may use a driver or coordinate firmware."]}
      ]
    ],
    edges: [
      {from: "matrix",to: "manifest",kind: "relation",title: ["VINTF 匹配", "VINTF match"],refs: ["vintf"],detail: ["兼容性检查比对要求与供给，判断框架和设备软件能否组合。", "Compatibility checks compare requirements against provided capabilities for a framework and device pair."]},
      {from: "matrix",to: "client",kind: "relation",title: ["接口要求", "Requirements"],refs: ["hal"],detail: ["框架代码使用的接口要符合已声明的兼容性要求。", "The framework client relies on an interface covered by compatibility requirements."]},
      {from: "manifest",to: "impl",kind: "relation",title: ["实例声明", "Instance"],refs: ["hal"],detail: ["清单给出实例身份。运行时可达性还取决于启动、注册与权限。", "The manifest names an instance. Startup, registration and permissions determine runtime access."]},
      {from: "client",to: "impl",kind: "control",title: ["Binder 请求", "Binder call"],refs: ["hal"],detail: ["代理通过 Binder 发送方法编号与序列化参数，由厂商服务分发。", "The proxy sends a method code and marshalled parameters via Binder for vendor dispatch."]},
      {from: "impl",to: "client",kind: "reply",title: ["状态或结果", "Status or result"],refs: ["hal"],detail: ["同步方法通过 Binder 回复状态或返回对象。连续大数据可另用共享缓冲。", "A synchronous method replies with status or an object. Streaming payloads can use separate shared buffers."]}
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
        {id: "reader",title: "EventHub",sub: ["读取输入事件", "Read input events"],refs: ["input"],detail: ["EventHub 打开输入设备节点，从内核读取 Linux 输入事件。", "EventHub opens input device nodes and reads Linux input events."]},
        {id: "input",title: "InputReader",sub: ["解析触摸信息", "Interpret touches"],refs: ["input"],detail: ["InputReader 根据设备类型、轴和映射配置生成 Android 输入事件。", "InputReader interprets axes and device configuration to produce Android input events."]}
      ],
      [["内核", "Kernel"],
        {id: "core",title: ["GKI · 输入子系统", "GKI · input core"],sub: ["evdev 设备接口", "evdev interface"],refs: ["gki", "input"],detail: ["通用内核的输入框架将驱动报告的事件提供给 evdev 等处理程序。", "The common kernel input core supplies events to handlers such as evdev."]},
        {id: "driver",title: ["厂商驱动模块", "Vendor module"],sub: ["通过 KMI 使用内核符号", "Use exported KMI symbols"],refs: ["gki", "kmi"],detail: ["本例触摸控制器驱动以模块加载，通过稳定范围内的内核符号注册输入设备并上报事件。", "This example loads a touch controller driver as a module using supported kernel symbols to register a device and report input."]}
      ]
    ],
    edges: [
      {from: "driver",to: "core",kind: "data",title: ["输入事件", "Input events"],refs: ["input", "kmi"],detail: ["驱动上报触点坐标和同步事件，输入子系统按设备分发。", "The driver reports contact coordinates and synchronization events to the input core."]},
      {from: "core",to: "reader",kind: "data",title: ["evdev 读取", "evdev read"],refs: ["input"],detail: ["用户空间从设备文件读取 input_event 记录。", "Userspace reads input_event records from a device file."]},
      {from: "reader",to: "input",kind: "data",title: ["原始事件", "Raw events"],refs: ["input"],detail: ["框架输入读取逻辑取走按设备区分的事件批次。", "Input processing receives raw events identified by device."]}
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
    summary: ["在普通流式播放中，正返回值表示本次接受的写入量。样本进入播放队列后，还需混音和设备输出。左侧看样本，右侧看读写位置。", "In this streaming example, a positive return value tells you how much was accepted for playback. Mixing and device output follow. The left side shows samples, the right side shows read and write positions."],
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
      {from: "client",to: "rear",kind: "control",title: ["提交位置", "Commit"],refs: ["buf"],detail: ["提交时更新 mRear，使新数据对读端可见。", "Updating mRear on release publishes new frames to the reader."]},
      {from: "client",to: "mix",kind: "data",title: ["共享 PCM 帧", "Shared PCM"],refs: ["buf", "inputstream"],detail: ["服务端从同一块音轨内存读样本。应用每次写入无需再以 Binder 事务搬运这些帧。", "The server reads the same shared track memory. Each write can publish samples without sending those frames in a Binder transaction."]},
      {from: "mix",to: "front",kind: "reply",title: ["释放区间", "Release"],refs: ["buf"],detail: ["读完的空间可以重复使用。服务端在满足唤醒条件时通知等待者。", "Consumed space can be reused. The server wakes waiters when wake conditions are met."]},
      {from: "front",to: "rear",kind: "relation",title: ["计算占用量", "Occupancy"],refs: ["buf"],detail: ["正常运行时，用写位置减读位置得到已提交且未消费的帧数。环形地址还要处理回绕。", "During normal playback the write position minus the read position gives queued frames. Addressing handles wraparound separately."]}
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
      {from: "aps",to: "manager",kind: "control",title: ["评估策略", "Evaluate policy"],refs: ["aps", "apm"],detail: ["服务把有效请求交给策略管理器，设备连接状态变化也可引起重新选路。", "The service passes validated requests to the manager. A change in device availability can also cause rerouting."]},
      {from: "manager",to: "patch",kind: "control",title: ["应用路由", "Apply route"],detail: ["输出设备发生变化时，策略侧通过客户端接口请 AudioFlinger 更新连接，必要时调用 HAL。", "For a changed output device the policy side requests a patch update through its client interface to AudioFlinger and the HAL when needed."],refs: ["apm"]},
      {from: "flinger",to: "patch",kind: "control",title: ["建立或更新连接", "Create or update"],refs: ["flinger", "halfmq"],detail: ["打开输出流和端口间的连接有各自的生命周期。设备切换不要求应用每次重新调用 play()。", "Output streams and port connections have separate lifetimes. An app need not call play() again on every route change."]}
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
        {id: "mic",title: ["麦克风与前端", "Microphone"],sub: ["采集并数字化", "Capture and digitize"],refs: ["mic"],detail: ["内置麦克风及采集电路把声音转换为数字样本，具体处理和通道数取决于硬件。", "The microphone and front end produce digital samples. Hardware determines channel count and processing."]},
        {id: "hal",title: ["输入 HAL", "Input HAL"],sub: ["读取设备输入", "Read device input"],refs: ["routing"],detail: ["输入流把设备端的音频提供给框架。不同的输入设备可有不同的底层驱动。", "An input stream provides device audio to the framework. Different devices may use different drivers."]}
      ]
    ],
    edges: [
      {from: "mic",to: "hal",kind: "data",title: ["采集样本", "Input samples"],refs: ["routing"],detail: ["在本例中，硬件通过采集驱动和厂商后端提供样本。", "In this example capture drivers and the vendor backend supply hardware samples."]},
      {from: "hal",to: "thread",kind: "data",title: ["输入流", "Input stream"],refs: ["routing", "inputstream"],detail: ["系统通过输入流接口读取录音数据，具体传输方式与 HAL 接口有关。", "The system reads captured data through the input stream interface. Transport depends on the HAL."]},
      {from: "thread",to: "app",kind: "data",title: ["录音缓冲", "Record buffer"],refs: ["record", "inputstream"],detail: ["应用要及时读走样本，避免缓冲空间耗尽而丢帧。", "The app should read promptly to avoid losing frames when the buffer fills up."]},
      {from: "app",to: "thread",kind: "control",title: ["启动采集", "Start capture"],detail: ["系统还检查录音权限和并发政策。即使录音在运行，也可能因另一音源优先而收到静音。", "Permission and concurrency policy apply. A running recorder can receive silence if another capture has priority."],refs: ["mic", "record"]}
    ]
  },
  graphics: {
    title: ["一帧画面怎样出现在屏幕上？", "How does a frame reach the display?"],
    summary: ["沿一个 Surface 的缓冲看，先交接画面，再决定如何合成图层。", "Follow one Surface buffer through handoff and layer composition."],
    refs: ["graphics", "queue", "surface", "hwc", "fences", "disp"],
    rows: [
      [["生产端", "Producer"],
        {id: "app",title: ["应用渲染器", "App renderer"],sub: ["绘制窗口内容", "Draw window content"],refs: ["graphics"],detail: ["渲染器向 Surface 申请可写的图形缓冲，绘制完成后连同同步信息一起提交。", "A renderer requests a writable graphics buffer from a Surface and submits its work with synchronization information."]},
        {id: "queue",title: "BufferQueue",sub: ["管理缓冲槽", "Manage buffer slots"],detail: ["生产者取出空闲缓冲并排队提交，消费者获取后再释放。Gralloc 按尺寸、格式与用途分配底层内存。", "A producer dequeues and queues buffers. A consumer acquires and releases them. Gralloc allocates memory using size, format and usage."],refs: ["queue"]}
      ],
      [["合成与显示", "Display"],
        {id: "hwc",title: "Hardware Composer",sub: ["评估显示硬件能力", "Assess display capabilities"],detail: ["HWC 评估当前图层组合，确定哪些可以由显示硬件合成，哪些需要客户端先合成。", "HWC evaluates which layers display hardware can compose and which require prior client composition."],refs: ["hwc"]},
        {id: "sf",title: "SurfaceFlinger",sub: ["汇总可见图层", "Collect visible layers"],detail: ["系统合成服务结合缓冲、位置、裁剪和层级，协调各显示屏的最终合成。", "This system compositor combines buffers with position, crop and ordering information for each display."],refs: ["surface"]}
      ]
    ],
    edges: [
      {from: "app",to: "queue",kind: "data",title: ["提交缓冲", "Queue buffer"],refs: ["queue"],detail: ["queueBuffer 提交已绘制缓冲的引用及栅栏。消费者等写入完成后再读。", "queueBuffer submits a buffer reference with a fence. The consumer waits for writes to finish before reading."]},
      {from: "queue",to: "app",kind: "reply",title: ["复用", "Reuse"],refs: ["queue", "fences"],detail: ["dequeueBuffer 交给生产者一个可用槽，写入前须遵守释放栅栏。", "dequeueBuffer returns a slot. The producer must respect its release fence before writing."]},
      {from: "queue",to: "sf",kind: "data",title: ["交接图层缓冲", "Layer buffer"],refs: ["queue", "surface"],detail: ["图中合并了缓冲消费者和图层提交过程。图形缓冲可通过句柄共享，移交时可避免复制整帧。", "This view groups buffer consumption and layer submission. Shared graphics handles can avoid a full-frame copy."]},
      {from: "sf",to: "hwc",kind: "control",title: ["提交图层", "Validate"],refs: ["hwc"],detail: ["SurfaceFlinger 把图层交给 HWC 评估，根据结果完成客户端合成，再提交显示。", "SurfaceFlinger asks HWC to validate layers, performs required client composition and presents the result."]},
      {from: "hwc",to: "sf",kind: "reply",title: ["合成选择", "Composition type"],refs: ["hwc"],detail: ["硬件平面不足、缩放和混合能力等限制都可能改变合成选择。", "Plane availability, scaling and blending constraints can change the composition plan."]}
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
        {id: "service",title: "CameraService",sub: ["协调设备与会话", "Coordinate sessions"],refs: ["camhal"],detail: ["相机服务协调客户端使用相机，按已配置的流把拍摄任务交给设备会话。", "The camera service coordinates clients and submits work to the device session using configured streams."]},
        {id: "out",title: ["输出流", "Output streams"],sub: ["按目标交付缓冲", "Deliver by target"],refs: ["camhal"],detail: ["不同流可以有不同的格式和大小。缓冲何时分配和交给 HAL 取决于缓冲管理方式。", "Streams can differ in size and format. Buffer management determines when buffers reach the HAL."]}
      ],
      [["设备", "Device"],
        {id: "hal",title: "Camera HAL",sub: ["接收拍摄请求", "Accept capture requests"],refs: ["camhal"],detail: ["设备实现把请求变成硬件设置，按帧号回报结果。多个请求可以同时在管线中。", "The implementation turns requests into hardware settings and reports results by frame number. Multiple requests can be in flight."]},
        {id: "isp",title: ["传感器与 ISP", "Sensor and ISP"],sub: ["曝光、读出、处理", "Expose, read and process"],refs: ["camhal", "isp"],detail: ["图像信号处理器可做去马赛克、降噪和颜色处理。实际步骤取决于硬件、目标格式与模式。", "An image signal processor can demosaic, reduce noise and process color. Steps depend on hardware, format and mode."]}
      ]
    ],
    edges: [
      {from: "req",to: "service",kind: "control",title: ["提交请求", "Capture"],refs: ["cam2"],detail: ["一次请求可选择一个或多个已配置的输出目标。", "A request may select one or more configured targets."]},
      {from: "service",to: "req",kind: "reply",title: ["结果参数", "Metadata"],refs: ["cam2"],detail: ["CaptureResult 记录实际使用的曝光时间等信息，结果还可能分批到达。", "CaptureResult reports settings such as actual exposure time. Metadata can arrive in parts."]},
      {from: "service",to: "hal",kind: "control",title: ["设置与流", "Settings"],refs: ["camhal"],detail: ["服务端把请求和对应输出流交给 HAL，设备处理后返回结果和缓冲。", "The service sends settings and output stream information to the HAL. The device returns results and buffers."]},
      {from: "hal",to: "service",kind: "reply",title: ["帧号与状态", "Frame status"],refs: ["camhal"],detail: ["帧号关联请求及返回结果。图像可用时机与结果回调时机可能不同。", "The frame number associates a request with its results. Image availability and result callbacks can differ in time."]},
      {from: "hal",to: "isp",kind: "control",title: ["配置采集", "Set capture"],refs: ["camhal"],detail: ["HAL 经厂商后端控制传感器和处理管线。", "The HAL configures the sensor and processing pipeline via the vendor backend."]},
      {from: "isp",to: "out",kind: "data",title: ["填充缓冲", "Fill buffer"],refs: ["camhal"],detail: ["经过处理的像素写入输出缓冲，经 HAL 和相机框架归还目标流。", "Processed pixels fill output buffers returned through the HAL and framework to the target stream."]},
      {from: "out",to: "result",kind: "data",title: ["交付图像", "Deliver image"],refs: ["cam2", "imageReader"],detail: ["目标各自消费缓冲。预览和拍照可用的组合受设备流配置限制。", "Each target consumes its buffers. The device limits supported combinations of preview and still outputs."]}
    ],
    notes: [
      [["预览正常，为什么取图会停？", "Why can image acquisition stall?"],["如果应用一直持有已取出的图像，空闲缓冲会逐渐耗尽。先检查 Image 是否及时关闭，再检查流组合和相机错误。", "Holding acquired images exhausts free buffers. Check that each Image is closed promptly, then inspect stream combinations and camera errors."]],
      [["从图像到屏幕", "From image to display"],["预览 Surface 消费图像后，画面还要经过图层合成和显示。拍摄结果回调本身无法证明屏幕已经显示这一帧。", "Preview still requires composition and display. A capture callback alone cannot confirm that the frame appeared on screen."]],
      [["Android 版本", "Android versions"],["Android 5.0 引入 Camera2 并弃用旧 Camera API。Android 13 起相机 HAL 支持 AIDL。应用接口和厂商接口分别演进。", "Android 5.0 introduced Camera2 and deprecated the original Camera API. Android 13 added AIDL camera HAL support. App and vendor interfaces evolve separately."]],
      [["设备形态", "Device forms"],["内置模组可能使用片上 ISP。接入外置 USB 摄像头时，设备可经 UVC 驱动和外置相机提供程序接入，能力以枚举结果为准。", "An internal module can use an on-chip ISP. An external USB camera can use a UVC driver and external camera provider. Check advertised capabilities."]]
    ]
  },
  media: {
    title: ["MP4 文件怎样变成一帧画面？", "How does an MP4 file become a frame?"],
    summary: ["以含有压缩视频轨的文件为例，图中选择解码到 Surface。", "Follow a compressed video track through a decoder configured for Surface output."],
    refs: ["media", "extractor", "codec", "tvhal", "queue"],
    rows: [
      [["文件", "File"],
        {id: "a",title: ["MP4 容器", "MP4 container"],sub: ["音轨与视频轨", "Audio and video tracks"],refs: ["extractor"],detail: ["文件组织多条轨道及时间信息。先查看视频轨格式以选择解码器。", "The container organizes tracks and timing information. The video format guides decoder selection."]},
        {id: "b",title: "MediaExtractor",sub: ["分离轨道", "Demultiplex tracks"],detail: ["选择视频轨后依次读取压缩样本及显示时间戳，再推进到下一样本。", "Select a track, read a compressed sample and presentation time, then advance."],refs: ["extractor"]}
      ],
      [["播放管线", "Playback"],
        {id: "c",title: "Surface",sub: ["接收解码图像", "Receive decoded frames"],refs: ["media", "queue"],detail: ["解码器作为图形缓冲生产者，消费者可以是显示管线。应用可控制输出缓冲是否送去渲染。", "A decoder produces graphics buffers for a consumer such as the display pipeline. The app can choose which outputs to render."]},
        {id: "d",title: "MediaCodec",sub: ["解码视频", "Decode video"],detail: ["按媒体格式配置解码器。输出可受帧重排序影响，输入和输出的时刻并不相同。", "Configure a decoder for the track format. Frame reordering can affect output timing."],refs: ["media"]}
      ]
    ],
    edges: [
      {from: "a",to: "b",kind: "data",title: ["读取轨道", "Read track"],refs: ["extractor"],detail: ["容器给出各轨的格式与样本边界。", "The container describes track formats and sample boundaries."]},
      {from: "b",to: "d",kind: "data",title: ["压缩样本与时间戳", "Samples and time"],refs: ["extractor", "media"],detail: ["应用将一段压缩数据和对应的微秒时间戳送入解码器。", "The app queues encoded data with its timestamp in microseconds."]},
      {from: "d",to: "c",kind: "data",title: ["交付画面", "Render frame"],refs: ["media", "queue"],detail: ["应用释放输出缓冲并选择渲染，Surface 才能接收该帧。", "Releasing an output buffer for rendering makes the frame available to the Surface."]}
    ],
    notes: [
      [["画面解出来就该显示吗？", "When is a frame due?"],["显示时间戳给出媒体时间。播放器要把媒体时间换算成播放时钟上的时刻，并与音频进度协调。", "Presentation timestamps are in media time. A player maps them to a playback clock and coordinates video with audio."]],
      [["结束条件", "End of stream"],["没有更多输入时提交结束标记，继续取出剩余输出直到看见输出结束标记。", "After marking the end of input, drain remaining frames until the decoder signals output end."]],
      [["Android 版本", "Android versions"],["Android 5.0 加入异步 MediaCodec 回调。Android 6.0 增加 MediaSync，可协调音视频播放。", "Android 5.0 added asynchronous MediaCodec callbacks. Android 6.0 added MediaSync for coordinated playback."]],
      [["设备形态", "Device forms"],["电视的直播信号还可能来自调谐器或 HDMI 输入，不能假设源头一定是文件。", "A TV can also receive a tuner or HDMI input. Its source may be a live signal."]]
    ]
  },
  input: {
    title: ["触摸屏幕之后，哪个窗口收到事件？", "Which window receives a touch?"],
    summary: ["从左下角开始，跟踪一次触点按下。", "Start at the lower left and follow a finger touching the screen."],
    refs: ["input", "input2", "sensor", "sensors", "tv"],
    rows: [
      [["系统与应用", "Dispatch"],
        {id: "a",title: ["目标窗口", "Target window"],sub: ["接收 MotionEvent", "Receive MotionEvent"],refs: ["input"],detail: ["目标窗口收到事件后，应用的视图层次进一步决定由哪个控件处理。", "After a window receives an event the view hierarchy determines which control handles it."]},
        {id: "b",title: "InputDispatcher",sub: ["选择目标窗口", "Select window"],refs: ["input"],detail: ["分发器结合触点位置、可触区域和窗口状态确定目标，向对应的输入通道发送事件。", "The dispatcher uses the touch point, touchable regions and window state to select a target input channel."]}
      ],
      [["事件读取", "Input"],
        {id: "c",title: ["触摸驱动", "Touch driver"],sub: ["上报触点", "Report contacts"],refs: ["input2"],detail: ["Linux 驱动把控制器报告转换为输入子系统的事件。一次触摸可由多个坐标、状态和同步事件组成。", "The Linux driver translates controller reports into input events. A touch can span coordinate, state and synchronization events."]},
        {id: "d",title: "InputReader",sub: ["转换事件", "Translate events"],refs: ["input"],detail: ["EventHub 从 evdev 获取内核事件，InputReader 按设备配置进行分类和坐标转换。", "EventHub reads evdev events. InputReader applies device classification and coordinate transforms."]}
      ]
    ],
    edges: [
      {from: "c",to: "d",kind: "data",title: ["evdev 事件", "evdev events"],refs: ["input2"],detail: ["经 EventHub 读取原始事件，按同步边界组织一次触点更新。", "EventHub reads raw events grouped by synchronization boundaries."]},
      {from: "d",to: "b",kind: "data",title: ["指针事件", "Pointer event"],refs: ["input"],detail: ["转换后的事件携带动作、触点与时间信息。", "Translated events include actions, pointer information and timestamps."]},
      {from: "b",to: "a",kind: "data",title: ["输入通道", "Input channel"],refs: ["input"],detail: ["触摸序列的目标通常从按下时开始确定。", "Target selection for a touch sequence usually begins at pointer down."]}
    ],
    notes: [
      [["加速度数据也走这条路吗？", "What about acceleration?"],["加速度计的连续读数经 Sensors HAL 和传感器服务送给注册的监听者，接收者由订阅关系决定。", "Accelerometer readings travel through the Sensors HAL and sensor service to registered listeners. Subscriptions determine delivery."]],
      [["排查偏移", "Offset touches"],["坐标错误先比对设备坐标范围、屏幕方向和映射关系。窗口正确但控件不响应时再看应用分发。", "For misplaced touches check device ranges, rotation and mapping. If the right window receives the event, inspect view dispatch."]],
      [["Android 版本", "Android versions"],["Android 9 起后台应用接收连续传感器事件受到限制。这个规则针对传感器订阅。", "Android 9 restricted continuous sensor events for background apps. This rule concerns sensor subscriptions."]],
      [["设备形态", "Device forms"],["电视遥控器常通过方向键移动焦点，按键目标依赖焦点窗口。触屏按下首先要看触点位置。", "TV remotes often use directional keys and a focused window. Touch targeting starts with the contact position."]]
    ]
  },
  connectivity: {
    title: ["连上 Wi-Fi，为什么还不能联网？", "Why can Wi-Fi have no internet access?"],
    summary: ["上面观察网络状态，下面传送请求。连接管理服务向应用报告变化。", "Observe state above and follow the actual request below. Connectivity callbacks report changes to the app."],
    refs: ["net", "transport", "tls", "wifi"],
    rows: [
      [["观察状态", "State"],
        {id: "a",title: ["应用回调", "App callback"],sub: ["监听默认网络", "Watch default network"],refs: ["net"],detail: ["应用注册默认网络回调，收到可用、能力变化和失去网络等事件。回调中的 Network 标识一张网络。", "The app registers for default network changes, including availability, capability updates and loss. A Network identifies a particular network."]},
        {id: "b",title: "ConnectivityManager",sub: ["提供连接信息", "Expose connectivity"],refs: ["net"],detail: ["系统暴露当前网络、能力与链路属性。传输类型说明如何接入，验证状态反映系统探测结果。", "The system exposes networks, capabilities and link properties. Transport describes access technology and validation reflects system probes."]}
      ],
      [["实际访问", "Traffic"],
        {id: "c",title: ["应用套接字", "App socket"],sub: ["发起连接", "Connect"],refs: ["tls"],detail: ["应用通过网络库打开连接，未显式指定网络的常规新连接通常使用应用默认网络。", "A library opens a connection. Ordinary new connections typically follow the app default unless bound explicitly."]},
        {id: "d",title: ["网络接口", "Network interface"],sub: ["传输数据包", "Carry packets"],refs: ["wifi"],detail: ["系统依据路由转发流量，Wi-Fi 和蜂窝可以同时存在，也可能有 VPN 叠加。", "Routing directs traffic. Wi-Fi and cellular can coexist with a VPN overlay."]}
      ]
    ],
    edges: [
      {from: "a",to: "b",kind: "control",title: ["注册监听", "Register"],refs: ["net"],detail: ["注册的条件决定接收默认网络还是匹配请求的网络变化。", "Registration determines whether to observe the default or networks matching a request."]},
      {from: "b",to: "a",kind: "reply",title: ["网络能力", "Capabilities"],refs: ["net", "transport"],detail: ["INTERNET 表示具备联网配置，VALIDATED 表示系统验证成功。", "INTERNET means configured internet access. VALIDATED indicates successful system validation."]},
      {from: "a",to: "c",kind: "control",title: ["安排访问", "Schedule work"],refs: ["net", "tls"],detail: ["网络变化后，应用可以安排新的工作，仍要处理实际连接失败。", "An app can schedule new work after a change and must still handle connection failures."]},
      {from: "c",to: "d",kind: "data",title: ["请求数据", "Request bytes"],refs: ["tls"],detail: ["应用通过套接字发送数据，流量由内核网络栈和相应接口承载。", "The socket sends bytes through the kernel networking stack and the chosen interface."]}
    ],
    notes: [
      [["为什么酒店网络需要登录？", "Why does hotel Wi-Fi need a sign-in?"],["设备可以关联到热点并获得地址，门户仍可能要求登录。即使验证成功，具体服务器也可能不可达。", "A hotspot can assign an address before its captive portal grants access. Even validation cannot guarantee a particular server is reachable."]],
      [["切换网络", "Handover"],["默认网络变更后，要按 Network 区分新旧连接。旧套接字可能随原网络断开。", "Distinguish old and new connections by Network. Existing sockets may fail when the old network disappears."]],
      [["Android 版本", "Android versions"],["Android 7.0 引入默认网络回调。Android 8.0 起可在 onAvailable 之后等待能力和链路回调，避免同步查询的竞态。", "Android 7.0 added default network callbacks. From Android 8.0 wait for capability and link callbacks after onAvailable to avoid races."]],
      [["设备形态", "Device forms"],["仅 Wi-Fi 平板可能没有蜂窝回退路径。双连接手机也应检查实际默认网络。", "Wi-Fi-only tablets may lack cellular fallback. On a phone with both transports check the actual default network."]]
    ]
  },
  telephony: {
    title: ["有蜂窝信号，就能拿到位置吗？", "Does cellular service guarantee a location?"],
    summary: ["两列分别追踪蜂窝注册状态和位置更新。两边的权限、回调与数据来源各自独立。", "Follow service state on the left and location updates on the right. Each has its own permissions, callbacks and sources."],
    refs: ["sim", "sims", "callstate", "telelisten", "gpsmanager", "loc", "gps", "radio"],
    flow: false,
    rows: [
      [["应用", "App"],
        {id: "a",title: ["蜂窝状态监听", "Service listener"],sub: ["关注指定订阅", "Watch a subscription"],refs: ["callstate"],detail: ["使用 TelephonyCallback.ServiceStateListener 观察注册等状态，先确认权限和对应的订阅。", "Use TelephonyCallback.ServiceStateListener to observe registration state for the intended subscription with the required permissions."]},
        {id: "b",title: ["位置监听", "Location listener"],sub: ["接收位置更新", "Receive locations"],refs: ["gps"],detail: ["应用按精度需求和使用场景申请定位权限，处理回调中的位置和精度。", "The app requests location permissions for its use case and reads accuracy alongside position."]}
      ],
      [["框架入口", "Framework"],
        {id: "c",title: "TelephonyManager",sub: ["订阅与服务状态", "Subscription state"],refs: ["sim"],detail: ["可用 createForSubscriptionId 关联具体订阅。底层无线电服务负责与调制解调器交互。", "Use createForSubscriptionId to scope the manager. Radio services handle modem interactions."]},
        {id: "d",title: "LocationManager",sub: ["选择位置提供者", "Choose a provider"],refs: ["gpsmanager"],detail: ["系统可通过卫星定位或网络等提供者获得位置，可用性取决于设备和设置。", "Providers can use satellites or network information. Availability depends on hardware and settings."]}
      ]
    ],
    edges: [
      {from: "a",to: "c",kind: "control",title: ["注册监听", "Register"],refs: ["callstate"],detail: ["应用指定回调及执行器，选择相应订阅。", "Register a callback and executor for the intended subscription."]},
      {from: "c",to: "a",kind: "reply",title: ["注册状态", "Service"],refs: ["callstate"],detail: ["运营商注册状态无法单独证明数据网络可用。", "Registration alone cannot confirm working data service."]},
      {from: "b",to: "d",kind: "control",title: ["请求更新", "Request"],refs: ["gpsmanager"],detail: ["请求提供者、间隔等条件，系统仍会检查权限。", "Select a provider and interval subject to permission checks."]},
      {from: "d",to: "b",kind: "reply",title: ["位置与精度", "Location"],refs: ["gps"],detail: ["定位精度和更新时间取决于提供者与权限。", "Provider and permission affect accuracy and delivery."]},
      {from: "a",to: "b",kind: "relation",title: ["同一应用", "Same app"],refs: ["loc", "callstate"],detail: ["一个应用可以同时订阅两种信息。水平线只表示观察者的归属。", "One app can subscribe to both kinds of information. The horizontal link denotes common ownership."]}
    ],
    notes: [
      [["双卡时先看什么？", "What matters on a dual-SIM phone?"],["先确定订阅 ID，再看该订阅的状态。默认数据订阅和负责语音的订阅可能不同。", "Identify the subscription ID before interpreting state. Default data and voice subscriptions can differ."]],
      [["定位权限", "Location access"],["即使设备能精确定位，用户只授予大致位置时，应用得到的位置也会受限。", "Even capable hardware can yield approximate locations when the user grants only coarse access."]],
      [["Android 版本", "Android versions"],["Android 12 弃用 PhoneStateListener，新代码按事件实现 TelephonyCallback 接口。", "Android 12 deprecated PhoneStateListener. New code implements the relevant TelephonyCallback interfaces."]],
      [["设备形态", "Device forms"],["仅 Wi-Fi 平板也可能有卫星定位硬件。分别检查蜂窝能力和位置提供者。", "A Wi-Fi-only tablet may still have satellite positioning. Check telephony features and location providers independently."]]
    ]
  },
  power: {
    title: ["熄屏之后，系统何时能挂起？", "When can a screen-off system suspend?"],
    summary: ["图中跟踪一次保持唤醒的请求。左边是客户端，右边是尝试挂起的线程。", "Follow a request to stay awake. Clients are on the left and suspend coordination is on the right."],
    refs: ["suspend", "doze", "autoPower"],
    flow: false,
    rows: [
      [["用户空间", "Userspace"],
        {id: "a",title: ["唤醒锁客户端", "Wake lock client"],sub: ["保护有限的工作", "Keep work running"],refs: ["suspend"],detail: ["需要保持 CPU 工作的一段任务可以持有部分唤醒锁。完成后要及时释放。", "A task can hold a partial wake lock while it needs the CPU. Release it promptly when finished."]},
        {id: "b",title: "SystemSuspend",sub: ["协调挂起", "Coordinate suspend"],refs: ["suspend"],detail: ["服务维护阻止挂起的计数，并通过内核唤醒计数接口缩小检查与挂起之间的竞态。", "The service tracks suspend blockers and uses the kernel wakeup count protocol to guard against races."]}
      ],
      [["内核", "Kernel"],
        {id: "c",title: ["唤醒源", "Wakeup source"],sub: ["例如唤醒中断", "For example an IRQ"],refs: ["suspend"],detail: ["可唤醒设备的事件由硬件、驱动及内核共同处理。", "Hardware, drivers and the kernel handle wake-capable events."]},
        {id: "d",title: ["内核电源管理", "Kernel power manager"],sub: ["尝试挂起设备", "Attempt suspend"],refs: ["suspend"],detail: ["内核检查待处理的唤醒和设备状态，尝试进入支持的低功耗状态。", "The kernel checks pending events and device state before attempting a supported low-power state."]}
      ]
    ],
    edges: [
      {from: "a",to: "b",kind: "control",title: ["持有与释放", "Hold and release"],refs: ["suspend"],detail: ["这里合并框架层的唤醒锁管理。最后一把相关锁释放后才可能继续。", "Framework lock management is grouped here. The last relevant blocker must clear before proceeding."]},
      {from: "b",to: "d",kind: "control",title: ["尝试挂起", "Suspend"],refs: ["suspend"],detail: ["服务读取并回写 wakeup_count，检查通过后向内核请求挂起。", "The service reads and writes back wakeup_count before requesting suspend."]},
      {from: "c",to: "d",kind: "reply",title: ["唤醒事件", "Wakeup"],refs: ["suspend"],detail: ["检查期间出现唤醒事件可能使本次挂起失败。", "A wakeup during the check can abort this attempt."]},
      {from: "d",to: "b",kind: "reply",title: ["唤醒计数", "Wake count"],refs: ["suspend"],detail: ["计数发生变化时服务需要重试。", "The service needs to retry if the count changes."]}
    ],
    notes: [
      [["为什么后台工作也被延后？", "Why might background work wait?"],["Doze 会限制网络和后台任务并安排维护窗口。挂起关注处理器和设备能否进入低功耗状态，两者可以同时影响任务。", "Doze restricts networking and jobs and schedules maintenance windows. Suspend concerns processor and device power states. Both affect work."]],
      [["定位耗电", "Investigating drain"],["比较长时间持有的锁与频繁唤醒的来源，前者阻止睡眠，后者打断睡眠。", "Compare long-held locks with repeated wakeups. One prevents sleep and the other interrupts it."]],
      [["Android 版本", "Android versions"],["Android 6.0 引入 Doze。Android 10 用 SystemSuspend 服务接替 libsuspend 的相关职责。", "Android 6.0 introduced Doze. Android 10 moved suspend coordination from libsuspend to SystemSuspend."]],
      [["设备形态", "Device forms"],["车载系统还会处理车辆电源状态请求，熄灭显示屏和车辆请求关机是不同事件。", "Automotive systems also handle vehicle power-state requests. Display blanking and vehicle shutdown requests are separate events."]]
    ]
  },
  storage: {
    title: ["重启后，为什么闹钟可以先响？", "How can an alarm ring before the first unlock?"],
    summary: ["以启用文件级加密的设备为例。左右两列表示同一用户解锁前后的可用数据。", "With file-based encryption, compare access before and after one user unlocks."],
    refs: ["fp", "fbe", "storage", "headless"],
    rows: [
      [["应用", "App"],
        {id: "a",title: ["直接启动组件", "Direct Boot component"],sub: ["感知锁定状态", "Direct Boot aware"],refs: ["fp"],detail: ["声明可在 Direct Boot 运行的组件可以在用户解锁前响应锁定启动完成广播。", "A Direct Boot aware component can receive the locked boot completed broadcast before user unlock."]},
        {id: "b",title: ["解锁后任务", "After unlock"],sub: ["恢复用户功能", "Restore user features"],refs: ["fp"],detail: ["收到解锁通知后可以继续读取需要用户凭据的数据。", "After unlock, tasks can resume access to credential-encrypted data."]}
      ],
      [["存储", "Storage"],
        {id: "c",title: ["设备加密区 · DE", "Device encrypted"],sub: ["存放启动所需数据", "Essential startup data"],refs: ["fbe"],detail: ["通过设备保护存储上下文访问。例如保存闹钟运行必需的最少配置。", "Use a device-protected storage context for minimal startup state such as the next alarm."]},
        {id: "d",title: ["凭据加密区 · CE", "Credential encrypted"],sub: ["默认应用私有数据", "Default app data"],refs: ["fbe"],detail: ["默认私有存储受用户凭据保护，该用户首次解锁后才能访问。", "Default private storage becomes available after that user first unlocks."]}
      ]
    ],
    edges: [
      {from: "c",to: "a",kind: "data",title: ["读取必要配置", "Read essentials"],refs: ["fp"],detail: ["组件只能使用启动阶段已经可访问的数据及服务。", "Use only the data and services available at this stage."]},
      {from: "a",to: "b",kind: "control",title: ["用户解锁", "User unlock"],refs: ["fp"],detail: ["系统发送解锁事件，应用可恢复完整功能。", "The system signals unlock so the app can restore full functionality."]},
      {from: "d",to: "b",kind: "data",title: ["访问用户数据", "User data"],refs: ["fbe", "fp"],detail: ["首次解锁后再次锁屏通常仍能访问该用户的 CE 数据，直到用户停止或重启。", "After first unlock, ordinary screen relocking generally leaves CE accessible until the user stops or the device restarts."]}
    ],
    notes: [
      [["文件可解密就能随便读吗？", "Does decryption grant access?"],["解密解决数据何时可用。应用沙箱和共享存储访问规则还决定哪个应用可读。", "Encryption governs availability. App isolation and shared storage access rules also determine who may read a file."]],
      [["数据取舍", "What to store"],["把闹钟时间与完整私人日程分开，只把启动前必要的数据放在 DE。", "Separate the alarm time from private calendar details. Keep only required startup state in DE."]],
      [["Android 版本", "Android versions"],["Android 7.0 引入文件级加密和 Direct Boot。搭载 Android 10 或更高版本出厂的设备须使用文件级加密。", "Android 7.0 introduced file-based encryption and Direct Boot. Launching with Android 10 or higher requires file-based encryption."]],
      [["设备形态", "Device forms"],["车载多用户环境可能有独立的前台用户与后台系统用户，解锁状态要按用户判断。", "In a multi-user car the foreground user and background system user can differ. Check unlock state per user."]]
    ]
  },
  security: {
    title: ["开机时，谁验证系统镜像？", "Who verifies the system image at boot?"],
    summary: ["从锁定设备的一条 Android Verified Boot 验证链看，区分启动时验证与运行时读块校验。", "Follow a locked device using Android Verified Boot. Separate boot checks from block verification during reads."],
    refs: ["avb2", "verify", "avb", "bootloader", "ab"],
    flow: false,
    rows: [
      [["启动验证", "Boot checks"],
        {id: "a",title: ["引导加载程序", "Bootloader"],sub: ["沿信任链启动", "Follow the trust chain"],refs: ["bootloader"],detail: ["从硬件信任根开始，前一阶段检查下一阶段，引导加载程序使用受信任的密钥校验签名。", "Starting at a hardware root of trust, each stage checks the next. The bootloader uses trusted keys to verify signatures."]},
        {id: "b",title: "vbmeta",sub: ["签名元数据", "Signed metadata"],refs: ["avb2"],detail: ["签名保护分区摘要、哈希树描述符或委托给另一组密钥的分区信息。", "Signed metadata covers hashes, hash tree descriptors or delegated partition information."]}
      ],
      [["分区校验", "Partitions"],
        {id: "c",title: ["启动镜像", "Boot image"],sub: ["按摘要校验", "Verify a digest"],refs: ["avb2"],detail: ["较小的分区可以在加载时读取并对照预期摘要。", "A smaller partition can be read and checked against its expected digest at load time."]},
        {id: "d",title: "dm-verity",sub: ["按块校验", "Verify blocks on read"],refs: ["verify"],detail: ["内核可利用经过认证的根摘要和哈希树检查读出的块，适用于较大的只读分区。", "The kernel can use an authenticated root digest and hash tree to check blocks read from a large read-only partition."]}
      ]
    ],
    edges: [
      {from: "a",to: "b",kind: "control",title: ["验证签名", "Verify signature"],refs: ["avb2"],detail: ["校验密钥是否受信任并检查签名，同时按策略检查回滚索引。", "Check trust in the key and signature and apply rollback index checks."]},
      {from: "a",to: "c",kind: "control",title: ["比对摘要", "Check digest"],refs: ["avb"],detail: ["依据可信描述符检查启动所需镜像。", "Check required images using trusted descriptors."]},
      {from: "b",to: "d",kind: "relation",title: ["根摘要", "Root digest"],refs: ["avb2", "verify"],detail: ["引导阶段将受保护的验证参数传递给后续阶段，内核据此验证读取的数据。", "Authenticated parameters from boot underpin kernel checks on reads."]}
    ],
    notes: [
      [["为什么旧镜像签名正确仍可能被拒绝？", "Why can a correctly signed older image fail?"],["回滚保护会比较镜像的回滚索引和防篡改存储中的值。早于允许下限的镜像可能无法启动。", "Rollback protection compares image indices with tamper-evident storage. An image below the allowed floor can fail verification."]],
      [["验证范围", "Scope"],["启动链关注代码和受保护分区的完整性。用户文件的保密性由文件加密等机制提供。", "Verified Boot checks protected code and partitions. File encryption protects the confidentiality of user data."]],
      [["Android 版本", "Android versions"],["Android 8.0 引入 AVB 作为参考实现，支持分区委托和回滚保护。", "Android 8.0 introduced AVB as the reference implementation with partition delegation and rollback protection."]],
      [["设备形态", "Device forms"],["手机和车机要分别查受保护分区和信任根。多系统车机的 Android 验证链只能说明覆盖到的镜像。", "Check trust roots and partition coverage per device. An Android chain in a multi-OS car covers only its designated images."]]
    ]
  },
  build: {
    title: ["升级包安装完，为什么还要重启？", "Why reboot after installing an update?"],
    summary: ["以 Virtual A/B 更新为例，从构建产物跟到新系统启动。", "Trace a Virtual A/B update from build outputs through the new boot."],
    refs: ["soong", "pin", "ota", "ab", "avb", "bootloader"],
    rows: [
      [["制作与写入", "Preparation"],
        {id: "a",title: ["构建系统", "Build system"],sub: ["生成分区镜像", "Build partition images"],refs: ["soong"],detail: ["Soong 读取 Android.bp 等构建定义，生成模块。构建流程把模块装入相应分区并生成更新所需产物。", "Soong reads Android.bp build definitions to produce modules. The build packages them into partition images and update artifacts."]},
        {id: "b",title: "update_engine",sub: ["应用更新负载", "Apply update payload"],refs: ["ota"],detail: ["更新引擎在旧系统运行期间应用负载，启动相关分区可写入备用槽，动态分区使用快照。", "The engine applies a payload while the old system runs. Boot-critical partitions can use an inactive slot and dynamic partitions use snapshots."]}
      ],
      [["启动与合并", "New boot"],
        {id: "c",title: ["快照合并", "Snapshot merge"],sub: ["更新基础数据", "Update base data"],refs: ["ota"],detail: ["成功启动后把快照中的变化合并回基础设备，持久化新版本并回收临时空间。", "After successful boot, changes merge into base storage and temporary space is reclaimed."]},
        {id: "d",title: ["新系统启动", "New system boot"],sub: ["挂载更新后的视图", "Mount updated view"],refs: ["ota"],detail: ["引导程序选择目标槽，系统启动时组合基础数据与快照以读取更新后的分区。", "The bootloader selects the target slot. The system combines base data and snapshots to read updated partitions."]}
      ]
    ],
    edges: [
      {from: "a",to: "b",kind: "data",title: ["更新负载", "Payload"],refs: ["soong", "ota"],detail: ["打包工具把目标分区内容和更新操作组织成负载。", "Packaging tools encode target partition contents and operations into a payload."]},
      {from: "b",to: "d",kind: "control",title: ["切换与重启", "Reboot"],refs: ["ota"],detail: ["写入和必要检查完成后才进入新启动路径。", "The new boot follows installation and required checks."]},
      {from: "d",to: "c",kind: "control",title: ["确认成功", "Mark successful"],refs: ["ota"],detail: ["成功标记允许进入合并阶段。合并开始后回退条件随之改变。", "Successful boot enables merge. Rollback constraints change after it begins."]}
    ],
    notes: [
      [["快照省下了什么？", "What do snapshots save?"],["动态分区共享未变化的基础块，快照记录变化。所需空间受更新内容和压缩方式影响。", "Unchanged blocks are shared with base storage. Snapshot space depends on changes and compression."]],
      [["重启前后", "Before and after reboot"],["安装成功、成功引导和合并完成是三个状态。排查时要先确认停在了哪一步。", "Installation, successful boot and completed merge are three distinct milestones. Locate the failing stage first."]],
      [["Android 版本", "Android versions"],["Android 11 引入 Virtual A/B。Android 12 增加压缩快照能力以减少临时空间占用。", "Android 11 introduced Virtual A/B. Android 12 added compressed snapshots to reduce temporary space."]],
      [["设备形态", "Device forms"],["手机和平板可采用不同分区布局。检查是否启用 Virtual A/B、动态分区和快照压缩，不能从屏幕尺寸推断。", "Phones and tablets can ship with different layouts. Check Virtual A/B, dynamic partition and compression settings on each product."]]
    ]
  },
  debug: {
    title: ["一次卡顿，线程在跑还是在等？", "During a hitch, was the thread running or waiting?"],
    summary: ["使用 Perfetto 系统追踪，把应用工作区间与内核调度放在同一条时间轴。", "Line up app work with kernel scheduling on a Perfetto timeline."],
    refs: ["trace", "tracing", "perf", "cp", "ftrace", "watch"],
    rows: [
      [["事件来源", "Sources"],
        {id: "a",title: ["应用标记", "App slices"],sub: ["标记工作区间", "Mark work intervals"],refs: ["ftrace"],detail: ["应用可以给关键操作加开始与结束标记，区间时长包含被调度出去的时间。", "Apps can mark the start and end of critical work. Elapsed duration includes time off CPU."]},
        {id: "b",title: ["内核调度", "Scheduler"],sub: ["唤醒与上下文切换", "Wakeups and switches"],refs: ["perf"],detail: ["调度事件记录线程何时被唤醒以及哪条线程切换到 CPU 上运行。", "Scheduling events record wakeups and switches onto CPUs."]}
      ],
      [["采集与查看", "Tracing"],
        {id: "c",title: ["Perfetto 采集", "Perfetto recording"],sub: ["汇总追踪数据", "Collect trace data"],refs: ["trace"],detail: ["数据源按配置写入追踪缓冲，采集服务协调会话和输出。需要事先启用相关事件。", "Configured sources write into trace buffers. The service coordinates sessions and output. Enable the required events in advance."]},
        {id: "d",title: ["时间轴", "Timeline"],sub: ["对齐线程状态", "Align thread states"],refs: ["perf"],detail: ["在慢帧区间检查主线程与渲染线程的状态，再寻找相邻唤醒事件和依赖线程。", "Inspect main and render thread states around the slow frame and look for wakeups and dependencies."]}
      ]
    ],
    edges: [
      {from: "a",to: "c",kind: "data",title: ["追踪区间", "Trace slices"],refs: ["ftrace", "trace"],detail: ["通过 ATrace 等机制记录工作名称和时间边界。", "ATrace can provide names and boundaries of work intervals."]},
      {from: "b",to: "d",kind: "relation",title: ["调度轨道", "Scheduling track"],refs: ["perf"],detail: ["时间轴使用采集的调度事件重建线程状态，缺失的事件会限制判断。", "The timeline reconstructs thread states from recorded scheduling events. Missing events limit conclusions."]},
      {from: "c",to: "d",kind: "data",title: ["追踪文件", "Trace file"],refs: ["trace", "perf"],detail: ["处理器解析事件并建立线程、CPU 和时间区间之间的关联。", "The trace processor links events to threads, CPUs and time spans."]}
    ],
    notes: [
      [["20 ms 的区间等于占用 CPU 20 ms 吗？", "Does a 20 ms slice use 20 ms of CPU?"],["例如线程运行 5 ms、等待唤醒 12 ms、就绪后又等 3 ms。整个区间持续 20 ms，执行时间只有 5 ms。", "A thread might run for 5 ms, sleep for 12 ms and spend 3 ms runnable. The slice lasts 20 ms with 5 ms on CPU."]],
      [["下一步", "Where to look"],["就绪时间长先看 CPU 竞争，睡眠时间长再找唤醒源、锁或跨进程依赖。单个状态不能独立证明原因。", "For long runnable spans inspect contention. For sleeps investigate wakeups, locks or IPC dependencies. One state alone cannot establish cause."]],
      [["Android 版本", "Android versions"],["Android 9 引入设备端系统追踪应用，Android 10 起记录为 Perfetto 格式。", "Android 9 introduced the on-device System Tracing app. From Android 10 it records Perfetto format."]],
      [["设备形态", "Device forms"],["手表与手机都可以用 Android 调试工具，分析时要分别核对目标设备的 CPU 数量与实际调度轨道。", "Watches and phones share Android debugging tools. Check CPU count and scheduling tracks on each target."]]
    ]
  },
  fastRpc: {
    title: ["从 CPU 调用一次 DSP 函数", "Calling a DSP function from the CPU"],
    summary: ["假设主处理器把一组数字交给 DSP 求和，再取回结果。图中跟踪 FastRPC 的请求与返回，输入缓冲的传递方式取决于参数类型。", "Imagine asking a DSP to sum a list of numbers and return the result. Follow the FastRPC call and reply. Buffer handling depends on the argument types."],
    refs: ["qdev", "rpc", "driver"],
    rows: [
      [["CPU 用户态", "CPU user"],
        {id: "a",title: ["调用程序", "Caller"],sub: ["发起远程调用", "Invoke a remote method"],refs: ["qdev"],detail: ["应用调用接口生成的本地桩函数，参数包含输入与输出。", "The app calls a generated local stub with input and output arguments."]},
        {id: "b",title: ["FastRPC 用户库", "FastRPC library"],sub: ["整理参数与句柄", "Prepare invocation"],refs: ["rpc"],detail: ["桩代码编排参数，用户态库通过文件描述符与内核驱动交互。", "The stub marshals arguments and the userspace library talks to the driver through a file descriptor."]}
      ],
      [["驱动与远端", "Transport"],
        {id: "c",title: ["DSP 端", "DSP endpoint"],sub: ["还原参数并执行", "Unmarshal and execute"],refs: ["qdev"],detail: ["远端分发调用，由骨架代码还原参数并执行目标实现，返回状态和输出。", "Remote dispatch and skeleton code unpack arguments, run the implementation and return status and output."]},
        {id: "d",title: ["FastRPC 驱动", "FastRPC driver"],sub: ["协调传输与缓冲", "Coordinate transport"],refs: ["driver"],detail: ["Linux 驱动管理调用上下文，根据参数安排复制或内存映射并通过 rpmsg 发送调用消息。", "The Linux driver manages call context, handles copies or mappings and sends an invocation via rpmsg."]}
      ]
    ],
    edges: [
      {from: "a",to: "b",kind: "control",title: ["调用桩函数", "Call stub"],refs: ["rpc"],detail: ["函数调用被表示成可传递的接口方法和参数。", "The call becomes a method and a set of marshaled arguments."]},
      {from: "b",to: "d",kind: "control",title: ["提交调用", "Invoke"],refs: ["driver"],detail: ["驱动检查调用参数并建立上下文。", "The driver validates arguments and creates invocation context."]},
      {from: "d",to: "c",kind: "data",title: ["rpmsg 消息", "rpmsg message"],refs: ["driver"],detail: ["消息描述此次调用。大块数据可以通过映射访问，具体取决于缓冲与接口。", "A message describes the invocation. Large buffers may be accessed by mapping depending on the interface."]},
      {from: "c",to: "d",kind: "reply",title: ["完成响应", "Completion"],refs: ["driver"],detail: ["驱动用调用上下文匹配响应并通知等待方。", "The driver matches a response to its waiting context."]},
      {from: "d",to: "b",kind: "reply",title: ["状态与输出", "Results"],refs: ["driver"],detail: ["库向调用方返回状态，输出还可能位于预先提供的缓冲。", "The library returns status and outputs may reside in supplied buffers."]},
      {from: "b",to: "a",kind: "reply",title: ["返回结果", "Return"],refs: ["rpc"],detail: ["上层按接口约定解释输出及错误。", "The caller interprets results and errors according to the interface contract."]}
    ],
    notes: [
      [["谁决定一段工作运行在哪？", "What determines where code runs?"],["调用方选择已实现的远程接口。设备还要具备配套驱动、可用的 DSP 域和匹配的远端程序。", "The caller selects a remote interface. A compatible driver, DSP domain and remote implementation must be present."]],
      [["共享内存", "Shared memory"],["映射建立可访问的地址范围。调用消息仍要指明本次操作和参数。", "A mapping makes memory accessible. The invocation still identifies the operation and arguments."]],
      [["Android 版本", "Android versions"],["此图对照 Qualcomm 用户库与 Linux v6.12 驱动。Android 大版本无法确定厂商驱动版本。", "The references pair the public user library with Linux v6.12. An Android release alone cannot establish the vendor driver revision."]],
      [["设备形态", "Device forms"],["手机、车机和开发板开放的 DSP 域和访问权限可能不同，需查具体平台文档。", "Phones, cars and development boards can expose different DSP domains and permissions. Check platform documentation."]]
    ]
  }
};
