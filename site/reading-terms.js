import { scenes } from './reading-scenes.js?v=adc4733a1239';
import { sourcesFor } from './reading-sources.js?v=c434a289c80b';

// Each entry selects a connected subgraph in reading order. Use the same evidence and directions.
const entries = [
  ["init","Android init","process","init",["init","zyg","system"],["启动服务的首个用户空间进程","First userspace process"],["rc 文件给出启动条件。服务的实际顺序还与触发事件有关。","Service launch order also depends on triggers in rc files."]],
  ["Zygote","Android Zygote","framework","zyg",["child","zyg","process"],["派生应用进程的系统进程","Android process spawner"],["热启动复用已有进程时可以跳过派生。","A hot start can reuse a process without a fork."]],
  ["system_server","Android system server","process","system",["system","zyg","init"],["承载多个框架服务的进程","Framework service process"],["同一进程能注册多个服务，服务名和进程名要分开查。","Look up service names separately from the process that hosts them."]],
  ["audioserver","Android native audio server","process","native",["native","init","zyg"],["承载原生音频服务的进程","Native audio service process"],["AudioService 位于 system_server，混音服务运行在 audioserver。","AudioService runs in system_server while the mixer runs in audioserver."]],
  ["servicemanager","Binder service manager","process","directory",["directory","system","zyg"],["Binder 服务注册与查询","Binder service registry"],["找到服务后，通常直接通过 Binder 引用调用目标。","After lookup, clients normally use the returned Binder reference directly."]],
  ["ATMS","ActivityTaskManagerService","framework","task",["caller","task","process"],["管理页面与任务","Activity and task management"],["任务是页面的组织方式，一个任务可以涉及多个进程。","A task organizes activities and may span processes."]],
  ["AMS","ActivityManagerService","framework","process",["task","process","zyg"],["协调应用进程","App process management"],["创建进程之后，仍需等待应用线程报到和页面初始化。","Starting a process still leaves attachment and activity initialization."]],
  ["Proxy","Binder client proxy","ipc","proxy",["caller","proxy","send"],["Binder 调用方代理","Binder client proxy"],["本地接口调用可能直接使用服务对象。","An in-process local interface can use the service object directly."]],
  ["Stub","Binder server stub","ipc","stub",["receive","stub","impl"],["Binder 服务端分发入口","Binder server dispatch"],["这里限定 Binder 语境。其他远程调用框架的命名可能不同。","This is Binder terminology. Other RPC frameworks can use different names."]],
  ["DEX","Dalvik Executable","runtime","dex",["dex","art","jit"],["运行时字节码格式","Runtime bytecode format"],["同一个方法在不同执行阶段可能由解释器或已编译代码执行。","One method may run interpreted or compiled at different times."]],
  ["JIT","Just-in-time compilation","runtime","jit",["art","jit","cache"],["运行中编译热点代码","Compile hot code at runtime"],["是否触发编译取决于运行情况与运行时策略。","Execution patterns and runtime policy influence compilation."]],
  ["GKI","Generic Kernel Image","kernel","core",["driver","core","reader"],["通用内核镜像","Generic kernel image"],["厂商模块仍需匹配目标内核的模块接口。","Vendor modules need the matching kernel module interface."]],
  ["EventHub","Android Input EventHub","kernel","reader",["core","reader","input"],["读取内核输入事件","Kernel input event reader"],["设备的原始事件进入系统后仍需解码与分发。","Raw events still need translation and dispatch."]],
  ["AudioPolicyService","Android audio policy service","routePath","aps",["flinger","aps","manager"],["音频策略服务入口","Audio policy entry point"],["接收策略请求和搬运样本是两种职责。","Handling policy requests is separate from moving samples."]],
  ["AudioPolicyManager","Android audio policy manager","routePath","manager",["aps","manager","patch"],["选择输出和设备","Output and device selection"],["设备接入后能否被选中还受当前音频用途影响。","Usage can affect whether a connected device is selected."]],
  ["AudioRecord","android.media.AudioRecord","capture","app",["app","thread","hal"],["应用录音接口","Audio capture API"],["持续返回数据时也要检查麦克风权限与并发静音策略。","Check microphone access and capture silencing even when reads succeed."]],
  ["RecordThread","AudioFlinger RecordThread","capture","thread",["hal","thread","app"],["分发采集数据的录音线程","Capture distribution thread"],["一个输入流可以服务多条录音轨，实际并发由策略约束。","An input stream can serve multiple tracks subject to policy."]],
  ["SurfaceFlinger","Android system compositor","graphics","sf",["queue","sf","hwc"],["系统图层合成服务","System layer compositor"],["画完一个窗口与整屏显示完成是不同时间点。","A window finishing drawing and a display presenting the frame are separate milestones."]],
  ["BufferQueue","Android graphics BufferQueue","graphics","queue",["app","queue","sf"],["图形缓冲交接队列","Graphics buffer handoff"],["队列管理可用槽，同步栅栏还要保证读写完成。","Slots represent availability. Fences synchronize access."]],
  ["HWC","Hardware Composer","graphics","hwc",["hwc","sf","queue"],["协调显示硬件合成","Hardware composition"],["一帧中可同时有客户端合成与设备合成。","One frame can combine client and device composition."]],
  ["CameraService","Android camera service","camera","service",["req","service","hal"],["协调相机设备访问","Camera access service"],["应用提交请求与收到结果之间可以有多帧在处理。","Several frames can be in flight before results arrive."]],
  ["ISP","Image Signal Processor","camera","isp",["hal","isp","out"],["图像信号处理器","Image signal processor"],["原始图像与预览输出经过的处理步骤可以不同。","Raw and preview streams may use different processing stages."]],
  ["MediaExtractor","android.media.MediaExtractor","media","b",["a","b","d"],["从容器读取样本","Track demultiplexer"],["取出的视频样本通常仍是压缩数据。","Extracted video samples typically remain compressed."]],
  ["MediaCodec","android.media.MediaCodec","media","d",["b","d","c"],["媒体编解码接口","Codec API"],["解码器可以把画面直接交给 Surface。编码器则产生压缩输出。","Decoders can render to a Surface. Encoders produce compressed output."]],
  ["InputReader","Android InputReader","input","d",["c","d","b"],["解码输入设备事件","Input translation"],["坐标转换在分发前完成，命中窗口还要看窗口布局。","Coordinate conversion precedes dispatch. Window layout affects targeting."]],
  ["InputDispatcher","Android InputDispatcher","input","b",["d","b","a"],["向目标窗口发送事件","Window event dispatcher"],["窗口内部由哪个控件消费事件，还要看应用的视图分发。","Within the window, app view dispatch determines which control handles the event."]],
  ["ConnectivityManager","android.net.ConnectivityManager","connectivity","b",["b","a","c"],["查询和监听网络","Network monitoring"],["默认网络切换后仍需处理已有连接的错误。","Handle existing connection failures during network changes."]],
  ["TelephonyManager","android.telephony.TelephonyManager","telephony","c",["c","a","b"],["电话和蜂窝服务接口","Cellular service API"],["双卡场景先确认当前订阅。","Check the subscription first on dual-SIM devices."]],
  ["LocationManager","android.location.LocationManager","telephony","d",["d","b","a"],["位置提供者接口","Location provider API"],["位置权限、开关和提供者可用性都影响结果。","Permissions, settings and provider availability affect results."]],
  ["SystemSuspend","Android SystemSuspend service","power","b",["a","b","d"],["系统挂起协调服务","System suspend coordinator"],["显示屏熄灭时，CPU 仍可能在执行任务。","The CPU can remain active while the screen is off."]],
  ["vbmeta","Verified Boot metadata","security","b",["a","b","d"],["经过签名的验证元数据","Signed verification metadata"],["元数据包含验证依据，实际分区内容仍需校验。","Partition contents must still be checked against the metadata."]],
  ["dm-verity","Device-mapper verity target","security","d",["d","b","a"],["按块验证完整性","Block integrity checking"],["哈希树验证要以可信的根摘要为前提。","Hash tree verification depends on a trusted root digest."]],
  ["update_engine","Android update engine","build","b",["a","b","d"],["应用系统更新负载","System update payload installer"],["写入完成之后还需验证新系统能否正常启动。","Successful installation still requires a successful boot."]],
  ["Perfetto","Perfetto tracing system","debug","c",["a","c","d"],["系统追踪与分析","System tracing and analysis"],["解释空白区间之前先核对数据源与采集范围。","Check enabled sources and recording coverage before interpreting gaps."]],
  ["FastRPC","Qualcomm FastRPC","fastRpc","b",["a","b","d"],["CPU 与 DSP 间的远程调用","Remote calls to a DSP"],["只有适配该接口的工作才能按这条路径交给 DSP。","This path applies to work exposed through a compatible remote interface."]]
];
const domains = {process:'framework', routePath:'audio', capture:'audio', fastRpc:'kernel'};
const pair = value => Array.isArray(value) ? {zh:value[0],en:value[1]} : {zh:value,en:value};

export const readingTerms = entries.map(([term,full,key,focus,path,name,note]) => {
  const scene = scenes[key];
  const all = scene.rows.flatMap(row=>row.slice(1));
  const target = all.find(n=>n.id===focus);
  const nodes = path.map((id,col)=>{
    const n = all.find(n=>n.id===id);
    return {id,col,row:0,label:pair(n.title),sub:pair(n.sub),focus:id===focus};
  });
  const links = path.slice(1).map((next,i)=>scene.edges.find(e=>
    e.from===path[i] && e.to===next || e.to===path[i] && e.from===next));
  const edges = links.map(({from,to,kind,title})=>({from,to,kind,label:pair(title)}));
  const questions = links.map(e=>{
    const action = pair(e.title);
    return {q:pair([`图中的“${action.zh}”指什么？`,`What does “${action.en}” mean here?`]), a:pair(e.detail)};
  });
  const other = nodes.find(n=>!n.focus && n.col===1) || nodes[2];
  questions.push({q:pair([`${other.label.zh} 负责什么？`,`What does the ${other.label.en} component do?`]),
    a:pair(all.find(n=>n.id===other.id).detail)});
  const sources = sourcesFor([...(target.refs || []),...links.flatMap(e=>e.refs || []),...scene.refs]);
  const tier = pair(scene.rows.find(row=>row.includes(target))[0]);
  const role = pair(target.sub);
  return {id:term.toLowerCase(),term,full,name:pair(name),domain:domains[key]||key,
    source:sources[0].url,sources,definition:pair(target.detail),scope:pair(scene.summary),note:pair(note),
    position:pair([tier.zh+' · '+role.zh,tier.en+' · '+role.en]),
    questions,diagram:{caption:pair(scene.title),nodes,edges}};
});
