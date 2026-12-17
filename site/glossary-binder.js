import {sourcesFor} from './reading-sources.js?v=7dea88045ff5';

const p=(zh,en)=>({zh,en});
const qa=(q,a)=>({q,a});
const node=(id,col,label,sub)=>({id,col,row:0,label,sub,focus:col===1});
const link=(from,to,kind,label)=>({from,to,kind,label});

export const binderTerms=[
  {
    id:'parcel',term:'Parcel',full:'android.os.Parcel',domain:'ipc',
    name:p('Binder 消息容器','Binder message container'),
    definition:p('跨进程调用时，Parcel 装载要传递的数据和对象引用。调用端把方法参数写进去，服务端按约定读出参数。','A Parcel holds data and object references for Binder. The caller writes arguments and the service reads them using the same contract.'),
    position:p('位于调用两端的接口代码中。图中以一次请求里的任务编号为例。','Used by the interface code at both ends. This example carries a task ID.'),
    note:p('Parcel 的格式可能随实现变化，长期保存数据应选择稳定的存储格式。','Parcel formats may change. Use a stable format for long-term storage.'),
    questions:[
      qa(p('为什么要装进容器？','Why pack the arguments?'),p('两个进程有各自的地址空间。服务需要能在自己的进程里还原参数。','Each process has its own address space. The service needs to reconstruct arguments locally.')),
      qa(p('谁负责读写？','Who reads and writes?'),p('在这个 AIDL 例子里，Proxy 写入任务编号 42，Stub 解出编号并调用服务实现。','In this AIDL example the proxy writes ID 42. The stub reads the ID and calls the service method.')),
      qa(p('结果怎么回来？','How does a result return?'),p('同步方法可用回复 Parcel 带回结果，客户端代理读出后交给调用方。','A synchronous method can return its result in a reply Parcel. The proxy reads it for the caller.'))
    ],
    diagram:{caption:p('图中只画请求方向，Binder 驱动负责跨进程投递。','Request direction only. The Binder driver delivers the transaction across processes.'),
      nodes:[node('proxy',0,p('Proxy','Proxy'),p('客户端','Client')),node('parcel',1,p('Parcel','Parcel'),p('任务编号 42','Task ID 42')),node('stub',2,p('Stub','Stub'),p('服务端','Server'))],
      edges:[link('proxy','parcel','data',p('写参数','Write ID')),link('parcel','stub','data',p('投递后读取','Read after delivery'))]},
    scope:p('Android Binder 通信，示例使用 Java AIDL 接口。','Android Binder with a Java AIDL interface.'),
    sources:sourcesFor(['parcel','binder','aidl'])
  },
  {
    id:'oneway',term:'oneway',full:'AIDL oneway',domain:'ipc',
    name:p('单向调用','One-way call'),
    definition:p('跨进程时，oneway 允许调用者提交请求后继续工作，无需等待服务端执行完成。','For a remote call, oneway lets the caller continue after submitting the request without waiting for the service to finish.'),
    position:p('写在 AIDL 接口或方法声明中，决定远程调用是否等待回复。','An AIDL interface or method modifier that changes whether a remote call waits for a reply.'),
    note:p('同进程的本地直接调用仍同步执行。仅把返回类型写成 void 也不会自动获得单向语义。','Direct local calls remain synchronous. A void return type alone does not make a call one-way.'),
    questions:[
      qa(p('适合什么场景？','When is this useful?'),p('例如发送一条无需立即拿到处理结果的状态通知。','For example, sending a notification when no immediate result is needed.')),
      qa(p('先后次序如何？','How are calls ordered?'),p('针对同一个 Binder 节点的单向事务由 Binder 串行投递处理。','Binder serializes asynchronous transactions to the same Binder node.')),
      qa(p('如何得知任务完成？','How can the sender know it finished?'),p('提交返回只说明调用方可以往下执行。需要结果时可另外设计回调。','Submission lets the caller proceed. Use a separate callback if the caller needs a result.'))
    ],
    diagram:{caption:p('单向通知只画提交与投递，业务完成通知需要另行约定。','A one-way notification shows submission and delivery. Completion needs a separate protocol.'),
      nodes:[node('caller',0,p('调用者','Caller'),p('发送通知','Send notice')),node('tx',1,p('oneway','oneway'),p('异步事务','Async transaction')),node('server',2,p('服务端','Service'),p('处理通知','Handle notice'))],
      edges:[link('caller','tx','control',p('提交','Submit')),link('tx','server','control',p('投递','Deliver'))]},
    scope:p('跨进程 AIDL 调用。','Remote AIDL calls.'),
    sources:sourcesFor(['thread','aidl'])
  }
].map(entry=>({...entry,source:entry.sources[0].url}));
