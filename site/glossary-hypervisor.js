const src = (title, url) => ({title, url});
const pair = (zh, en) => ({zh, en});
const detail = (position, diagram, questions, scope, note, sources) => ({position, diagram, questions, scope, note, sources});

const avf = 'https://source.android.com/docs/core/virtualization';
const avfArch = 'https://source.android.com/docs/core/virtualization/architecture';
const armVirt = 'https://developer.arm.com/-/media/Arm%20Developer%20Community/PDF/Learn%20the%20Architecture/Armv8-A%20virtualization.pdf';
const qVirt = 'https://docs.qualcomm.com/bundle/publicresource/topics/80-70022-3/virtualization.html';
const gunyah = 'https://github.com/quic/gunyah-hypervisor';

export const metadata = [
  {id:'el2', term:'EL2', full:'Exception Level 2', name:pair('ARM 虚拟化控制级别','ARM virtualization exception level'), domain:'virtualization', source:armVirt, aliases:['Exception Level 2']},
  {id:'vm', term:'VM', full:'Virtual Machine', name:pair('虚拟机','Virtual machine'), domain:'virtualization', source:avf, aliases:['virtual machine','虚拟机']},
  {id:'type1', term:'Type-1 hypervisor', full:'Type-1 hypervisor', name:pair('裸机型 Hypervisor','Bare-metal hypervisor'), domain:'virtualization', source:gunyah, aliases:['Type 1 hypervisor','裸机型Hypervisor']},
  {id:'stage2', term:'Stage-2', full:'Stage-2 translation', name:pair('第二阶段地址转换','Second-stage address translation'), domain:'virtualization', source:armVirt, aliases:['Stage-2 translation','stage 2']},
  {id:'avf', term:'AVF', full:'Android Virtualization Framework', name:pair('Android 虚拟化框架','Android Virtualization Framework'), domain:'virtualization', source:avf},
  {id:'pkvm', term:'pKVM', full:'protected Kernel-based Virtual Machine', name:pair('受保护的 KVM 虚拟化','Protected KVM virtualization'), domain:'virtualization', source:avfArch, aliases:['protected KVM']},
  {id:'pvm', term:'pVM', full:'protected virtual machine', name:pair('受保护虚拟机；车载资料中的 PVM 另有含义','Protected virtual machine; automotive PVM has a different meaning'), domain:'virtualization', source:avf, aliases:['protected VM']},
  {id:'microdroid', term:'Microdroid', full:'Microdroid', name:pair('运行在 pVM 中的精简 Android','A small Android OS for a pVM'), domain:'virtualization', source:'https://source.android.com/docs/core/virtualization/microdroid'},
  {id:'vmm', term:'VMM', full:'Virtual Machine Monitor', name:pair('虚拟机监控器','Virtual machine monitor'), domain:'virtualization', source:avf, aliases:['Virtual Machine Monitor']},
  {id:'virtio', term:'VirtIO', full:'Virtual I/O device standard', name:pair('虚拟 I/O 设备接口','Virtual I/O device interface'), domain:'virtualization', source:'https://source.android.com/docs/automotive/sdv/workstreams/core/requirements'},
  {id:'gunyah', term:'Gunyah', full:'Qualcomm Gunyah Hypervisor', name:pair('高通开源 Type-1 Hypervisor','Qualcomm open-source Type-1 hypervisor'), domain:'virtualization', source:gunyah},
  {id:'qhee', term:'QHEE', full:'Qualcomm Hypervisor Execution Environment', name:pair('高通 Hypervisor 执行环境','Qualcomm Hypervisor Execution Environment'), domain:'virtualization', source:'https://www.qualcomm.com/news/onq/2019/08/secure-boot-and-image-authentication-improvements'},
  {id:'pvm-vehicle', term:'PVM / GVM', aliases:['GVM'], full:'Physical or Primary Virtual Machine / Guest Virtual Machine', name:pair('车载主虚拟机与 Guest 虚拟机','Automotive primary and guest virtual machines'), domain:'virtualization', source:'https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/dolby-qualcomm-white-paper.pdf'},
  {id:'vhe', term:'VHE', full:'Virtualization Host Extensions', name:pair('虚拟化主机扩展','Virtualization Host Extensions'), domain:'virtualization', source:qVirt},
  {id:'kvm', term:'KVM', full:'Kernel-based Virtual Machine', name:pair('内核虚拟机','Kernel-based Virtual Machine'), domain:'virtualization', source:qVirt}
];

export const termEntries = {
  el2: {
    definition:pair('EL2 是 Arm AArch64 中用于虚拟化控制的异常级。独立 Hypervisor 通常在 EL2 运行，Guest OS 运行在 EL1，应用运行在 EL0。','EL2 is the Arm AArch64 exception level that controls virtualization. A standalone hypervisor commonly runs at EL2, while a guest OS runs at EL1 and applications at EL0.'),
    note:pair('EL2 是处理器权限级别，不等于一个固定进程名，也不自动代表某个厂商 Hypervisor。','EL2 is a processor privilege level, not a fixed process name or an automatic reference to one vendor hypervisor.'),
    position:pair('在 Guest OS 与 Hypervisor 之间，负责虚拟 CPU、内存和设备访问的硬件控制。','Between guest OSes and the hypervisor, providing hardware controls for virtual CPUs, memory and devices.'),
    diagram:{caption:pair('典型 Arm 虚拟化分层：应用和 Guest OS 位于 EL0/EL1，Hypervisor 位于 EL2。','Typical Arm virtualization layering: applications and guest OSes are at EL0/EL1, and the hypervisor is at EL2.'),nodes:[{id:'app',col:0,row:0,label:pair('App','App'),sub:pair('EL0','EL0')},{id:'os',col:1,row:0,label:pair('Guest OS','Guest OS'),sub:pair('EL1','EL1')},{id:'hyp',col:2,row:0,label:pair('Hypervisor','Hypervisor'),sub:pair('EL2','EL2')}],edges:[{from:'app',to:'os',kind:'control',label:pair('系统调用','System call')},{from:'os',to:'hyp',kind:'control',label:pair('虚拟化控制','Virtualization control')} ]},
    questions:[{q:pair('为什么需要它？','Why is it needed?'),a:pair('它让一个物理 CPU 可以承载多个相互隔离的 EL1 操作系统。','It lets one physical CPU host multiple isolated EL1 operating systems.')},{q:pair('它具体控制什么？','What does it control?'),a:pair('它提供 Stage-2 地址转换、陷入与虚拟异常等机制，帮助把 Guest 看到的资源与真实硬件分开。','It provides Stage-2 translation, traps and virtual exceptions so guest-visible resources can be separated from hardware.')},{q:pair('最容易混淆什么？','What is commonly confused?'),a:pair('EL2 和 EL3 不是同一层。EL3 通常承载安全监控或固件，EL2 负责非安全世界的虚拟化。','EL2 and EL3 are different. EL3 commonly hosts secure monitor or firmware, while EL2 handles virtualization in the non-secure world.')}],
    scope:pair('Armv8-A 学习资料中的通用模型。具体 SoC 还要核对是否启用 VHE、pKVM、Gunyah 或其他实现。','A general model from Armv8-A learning material. A specific SoC still requires checking whether VHE, pKVM, Gunyah or another implementation is enabled.'),
    sources:[src('Armv8-A virtualization',armVirt)]
  },
  vm: {
    definition:pair('VM 是由 Hypervisor 提供的隔离执行环境，里面运行自己的操作系统和用户空间。它看到的是虚拟 CPU、内存和设备。','A VM is an isolated execution environment provided by a hypervisor, running its own OS and userspace with virtual CPUs, memory and devices.'),
    note:pair('VM 是资源和隔离边界，不等于一个单独的 Linux 进程。VMM 进程可以参与管理 VM，但 VM 的执行还涉及 Hypervisor 和 Guest kernel。','A VM is a resource and isolation boundary, not simply a Linux process. A VMM process may manage it, while execution also involves the hypervisor and guest kernel.'),
    position:pair('位于同一 SoC 上多个 Guest OS 的边界内，向每个 Guest 提供独立的运行视图。','The boundary for multiple guest OSes on one SoC, giving each guest an independent execution view.'),
    diagram:{caption:pair('多个 VM 共享物理硬件，但通过 Hypervisor 分配 CPU、内存和设备访问。','Multiple VMs share physical hardware while the hypervisor controls CPU, memory and device access.'),nodes:[{id:'vm1',col:0,row:0,label:pair('VM A','VM A'),sub:pair('Guest OS','Guest OS')},{id:'hyp',col:1,row:0,label:pair('Hypervisor','Hypervisor'),sub:pair('隔离与分配','Isolation / allocation')},{id:'vm2',col:2,row:0,label:pair('VM B','VM B'),sub:pair('Guest OS','Guest OS')}],edges:[{from:'vm1',to:'hyp',kind:'control',label:pair('资源请求','Resource request')},{from:'hyp',to:'vm2',kind:'relation',label:pair('共享硬件','Shared hardware')} ]},
    questions:[{q:pair('为什么需要它？','Why is it needed?'),a:pair('让不同 OS 或不同安全等级的工作负载共享一颗 SoC，同时保留资源和故障边界。','It lets different OSes or security levels share one SoC while keeping resource and failure boundaries.')},{q:pair('Guest 看到什么？','What does a guest see?'),a:pair('Guest 看到的是虚拟 CPU、虚拟内存地址空间和虚拟设备，真实设备由后端或直通机制承接。','A guest sees virtual CPUs, virtual address space and virtual devices. Backends or passthrough mechanisms handle physical devices.')},{q:pair('最容易混淆什么？','What is commonly confused?'),a:pair('“一个应用一个 VM”不是 VM 的定义。Android AVF 的 pVM 可以承载 Microdroid，也可以承载其他受支持的 Guest。','“One app, one VM” is not the definition. An AVF pVM can host Microdroid or another supported guest.')}],
    scope:pair('AOSP AVF 和 Qualcomm Gunyah 都使用 VM 作为隔离与资源分配单位，但具体调度、设备和生命周期接口取决于实现。','AOSP AVF and Qualcomm Gunyah both use VMs as isolation and resource units, while scheduling, devices and lifecycle interfaces depend on the implementation.'),
    sources:[src('AVF overview',avf),src('Gunyah Hypervisor',gunyah)]
  },
  stage2: {
    definition:pair('Stage-2 是 Hypervisor 为 Guest 的物理地址再做的一层地址转换与权限检查。它把 Guest 认为的物理地址限制在 Hypervisor 分配给它的真实内存范围内。','Stage-2 is an additional address translation and permission check applied by the hypervisor to guest physical addresses. It limits guest-visible physical addresses to memory assigned by the hypervisor.'),
    note:pair('Stage-2 解决的是 Guest 对物理内存的访问边界。它不能单独说明 DMA 设备已经被隔离，还需要 IOMMU/SMMU 等设备访问控制。','Stage-2 bounds guest memory access. It does not by itself prove DMA isolation, which also requires device access controls such as an IOMMU or SMMU.'),
    position:pair('位于 EL2 的内存隔离机制，连接 Guest 地址空间与物理内存所有权。','An EL2 memory-isolation mechanism connecting guest address spaces to physical-memory ownership.'),
    diagram:{caption:pair('Guest 的地址访问经过 Stage-1 和 Stage-2，最终才到达物理页。','Guest address access passes Stage-1 and Stage-2 before reaching a physical page.'),nodes:[{id:'guest',col:0,row:0,label:pair('Guest address','Guest address'),sub:pair('Guest OS 视角','Guest OS view')},{id:'s2',col:1,row:0,label:pair('Stage-2','Stage-2'),sub:pair('EL2 检查','EL2 check')},{id:'phys',col:2,row:0,label:pair('Physical page','Physical page'),sub:pair('已分配内存','Assigned memory')}],edges:[{from:'guest',to:'s2',kind:'data',label:pair('地址访问','Address access')},{from:'s2',to:'phys',kind:'control',label:pair('映射 / 权限','Mapping / permission')} ]},
    questions:[{q:pair('为什么需要它？','Why is it needed?'),a:pair('Guest kernel 需要自己的地址空间，但不能凭自己的页表访问其他 Guest 或 Hypervisor 的内存。','A guest kernel needs its own address space without being able to reach another guest or the hypervisor’s memory.')},{q:pair('它怎样工作？','How does it work?'),a:pair('Guest 的页表先完成 Stage-1 转换，Hypervisor 控制的 Stage-2 页表再检查最终物理页和访问权限。','The guest page tables perform Stage-1 translation, then hypervisor-controlled Stage-2 tables check the final physical page and permissions.')},{q:pair('最容易混淆什么？','What is commonly confused?'),a:pair('Stage-2 是内存映射机制，不是共享内存本身。共享内存需要所有者明确授予另一方访问权限。','Stage-2 is a mapping mechanism, not shared memory itself. Sharing requires the owner to grant access explicitly.')}],
    scope:pair('Arm 虚拟化和 AOSP pKVM 资料明确使用 Stage-2 说明隔离。设备 DMA 还要结合平台 IOMMU/SMMU 资料。','Arm virtualization and AOSP pKVM materials use Stage-2 to explain isolation. Device DMA additionally requires platform IOMMU/SMMU evidence.'),
    sources:[src('Armv8-A virtualization',armVirt),src('AVF architecture',avfArch)]
  },
  avf: {
    definition:pair('AVF 是 Android 提供的虚拟化框架，用于创建和管理更强隔离的 pVM，并把 Guest 生命周期、镜像验证和通信接入 Android。','AVF is Android’s virtualization framework for creating and managing strongly isolated pVMs, connecting guest lifecycle, image verification and communication to Android.'),
    note:pair('AVF 是 Android 的框架和参考实现集合，不等于所有设备都提供相同的 Hypervisor、VMM 或硬件能力。','AVF is a framework and reference implementation, not a promise that every device has the same hypervisor, VMM or hardware capabilities.'),
    position:pair('位于 Android 主系统与 pVM 之间，连接 VirtualizationService、crosvm、pKVM 和 Guest 镜像。','Between the Android host and pVMs, connecting VirtualizationService, crosvm, pKVM and guest images.'),
    diagram:{caption:pair('Android 通过 VirtualizationService 请求创建 pVM，crosvm 配置虚拟设备，pKVM提供保护。','Android asks VirtualizationService to create a pVM, crosvm configures virtual devices, and pKVM provides protection.'),nodes:[{id:'android',col:0,row:0,label:pair('Android host','Android host'),sub:pair('VirtualizationService','VirtualizationService')},{id:'crosvm',col:1,row:0,label:pair('crosvm','crosvm'),sub:pair('VMM','VMM')},{id:'pkvm',col:2,row:0,label:pair('pKVM','pKVM'),sub:pair('保护 pVM','Protect pVM')}],edges:[{from:'android',to:'crosvm',kind:'control',label:pair('创建 / 管理','Create / manage')},{from:'crosvm',to:'pkvm',kind:'control',label:pair('启动 / 配置','Launch / configure')} ]},
    questions:[{q:pair('为什么需要它？','Why is it needed?'),a:pair('为需要强隔离的代码提供可复用的 Android 接口和 Guest 运行环境。','It provides reusable Android interfaces and a guest environment for code needing stronger isolation.')},{q:pair('它怎样参与启动？','How does it participate in boot?'),a:pair('Android 侧验证并加载 pVM firmware，crosvm 准备镜像和虚拟设备，pKVM负责运行期隔离。','Android verifies and loads pVM firmware, crosvm prepares images and virtual devices, and pKVM enforces runtime isolation.')},{q:pair('最容易混淆什么？','What is commonly confused?'),a:pair('AVF 与 TrustZone 的职责不同。AOSP 明确说明 AVF 不是对 TrustZone 的完全替代。','AVF and TrustZone have different responsibilities. AOSP explicitly says AVF does not fully replace TrustZone.')}],
    scope:pair('AOSP 文档说明 AVF 主要面向具备支持的 ARM64 设备，x86_64 仅用于非保护 VM 测试。Android 13 引入安全虚拟化方向。','AOSP documents AVF primarily for supported ARM64 devices, with x86_64 support for unprotected VM testing. Android 13 introduced secure virtualization.'),
    sources:[src('Why AVF?', 'https://source.android.com/docs/core/virtualization/whyavf'),src('AVF overview',avf),src('AVF architecture',avfArch)]
  },
  pvm: {
    definition:pair('在 Android AVF 中，pVM 是 protected virtual machine，表示与 Android 主系统相互不信任的隔离 Guest。车载 Qualcomm/Dolby 资料中的 PVM 则表示 Physical 或 Primary Virtual Machine，语境不同。','In Android AVF, pVM means a protected virtual machine, an isolated guest mutually distrusted with the Android host. In Qualcomm/Dolby automotive material, PVM means Physical or Primary Virtual Machine, a different context.'),
    note:pair('大小写很重要。pVM 是 AVF 安全术语，PVM/GVM 是车载主 Guest 划分术语，不能混为一个概念。','Case matters. pVM is an AVF security term, while PVM/GVM names an automotive primary/guest split. They must not be merged.'),
    position:pair('pVM 位于 Android host 旁边；车载 PVM/GVM 则位于车载 SoC 的主 HLOS 与 Guest HLOS 分区中。','A pVM runs beside the Android host. Automotive PVM/GVM describes primary and guest HLOS partitions on a cockpit SoC.'),
    diagram:{caption:pair('同一个缩写在两个资料体系里指向不同关系，先看上下文再解释。','The same letters refer to different relationships in two documentation contexts.'),nodes:[{id:'avf',col:0,row:0,label:pair('Android host','Android host'),sub:pair('pVM · protected','pVM · protected')},{id:'primary',col:1,row:0,label:pair('Primary HLOS','Primary HLOS'),sub:pair('PVM · vehicle','PVM · vehicle')},{id:'guest',col:2,row:0,label:pair('Guest HLOS','Guest HLOS'),sub:pair('GVM · vehicle','GVM · vehicle')}],edges:[{from:'avf',to:'primary',kind:'relation',label:pair('不同语境','Different context')},{from:'primary',to:'guest',kind:'control',label:pair('车载协作','Automotive cooperation')} ]},
    questions:[{q:pair('为什么要区分？','Why distinguish them?'),a:pair('它们的隔离目标、软件角色和来源不同，混写会把 Android 安全虚拟化误解成车载主从架构。','Their isolation goals, software roles and sources differ. Mixing them confuses Android secure virtualization with automotive primary/guest architecture.')},{q:pair('怎样判断当前含义？','How do you identify the meaning?'),a:pair('看是否与 protected、Microdroid、pKVM 一起出现，还是与 Primary HLOS、Guest HLOS、VirtIO-Snd 一起出现。','Check whether it appears with protected, Microdroid and pKVM, or with Primary HLOS, Guest HLOS and VirtIO-Snd.')},{q:pair('最容易混淆什么？','What is commonly confused?'),a:pair('PVM 不是一个跨厂商统一的汽车标准缩写，具体全称要回到引用它的产品资料。','PVM is not a universal automotive acronym. Its expansion must come from the product document that uses it.')}],
    scope:pair('本页保留 AVF 和 Qualcomm/Dolby 两个公开语境，未将任意车载平台都归入同一套 PVM/GVM 实现。','This page keeps the AVF and Qualcomm/Dolby public contexts separate and does not generalize them to every automotive platform.'),
    sources:[src('AVF overview',avf),src('Cabin tuning on DSPs','https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/dolby-qualcomm-white-paper.pdf')]
  },
  gunyah: {
    definition:pair('Gunyah 是 Qualcomm 公开的 Type-1 Hypervisor 项目，核心在较高权限级别运行，向多个 VM 提供 CPU、内存、设备和 VM 间通信所需的基础能力。','Gunyah is Qualcomm’s public Type-1 hypervisor project. Its core runs at a higher privilege level and provides the foundations for CPU, memory, devices and inter-VM communication across VMs.'),
    note:pair('Gunyah 开源仓库是参考项目，Qualcomm Linux 文档又有自己的 BSP、SoC 和配置范围。不能用项目名推断某台 Android 设备的私有实现。','The open-source Gunyah repository is a reference project, while Qualcomm Linux documentation has its own BSP, SoC and configuration scope. The project name does not identify a private Android implementation on a device.'),
    position:pair('位于 EL2，与 EL1 的 Resource Manager 或 Guest/Host OS 协作。','At EL2, cooperating with an EL1 resource manager or host/guest OSes.'),
    diagram:{caption:pair('Gunyah 核心提供低层隔离，Resource Manager 等较高层组件负责策略和 VM 管理。','The Gunyah core provides low-level isolation, while higher-level components such as the Resource Manager handle policy and VM management.'),nodes:[{id:'rm',col:0,row:0,label:pair('Resource Manager','Resource Manager'),sub:pair('策略 / 生命周期','Policy / lifecycle')},{id:'hyp',col:1,row:0,label:pair('Gunyah core','Gunyah core'),sub:pair('EL2 · 隔离','EL2 · isolation')},{id:'guest',col:2,row:0,label:pair('Guest VM','Guest VM'),sub:pair('EL1 / EL0','EL1 / EL0')}],edges:[{from:'rm',to:'hyp',kind:'control',label:pair('创建 / 资源','Create / resources')},{from:'hyp',to:'guest',kind:'data',label:pair('运行 / 虚拟设备','Run / virtual devices')} ]},
    questions:[{q:pair('为什么需要它？','Why is it needed?'),a:pair('让 Qualcomm 平台可以在同一 SoC 上隔离多个 OS 或受保护工作负载，并把非关键策略移到较低权限组件。','It lets Qualcomm platforms isolate multiple OSes or protected workloads on one SoC while delegating non-critical policy to lower-privilege components.')},{q:pair('谁真正管理 VM？','Who actually manages VMs?'),a:pair('Gunyah 核心提供基础机制，Resource Manager、VMM 和宿主软件承担更高层的创建、启动和资源配置职责。','The Gunyah core supplies primitives, while the Resource Manager, VMM and host software handle higher-level creation, launch and resource configuration.')},{q:pair('最容易混淆什么？','What is commonly confused?'),a:pair('Gunyah 不是 Android Framework 的一层，也不是 Linux 用户态库。它是平台虚拟化基础设施。','Gunyah is not an Android Framework layer or a Linux userspace library. It is platform virtualization infrastructure.')}],
    scope:pair('依据 Qualcomm 公开 Gunyah 仓库、Qualcomm Linux 软件概览和虚拟化指南。具体设备的 Hypervisor 配置仍需平台资料。','Based on Qualcomm’s public Gunyah repository, Qualcomm Linux software overview and virtualization guide. A device’s exact hypervisor configuration still requires platform evidence.'),
    sources:[src('Gunyah Hypervisor',gunyah),src('Enable virtualization · Qualcomm Linux',qVirt),src('Software Overview · Qualcomm Linux','https://docs.qualcomm.com/bundle/publicresource/topics/80-70014-115/overview.html')]
  },
  qhee: {
    definition:pair('QHEE 是 Qualcomm Hypervisor Execution Environment 的缩写。在 Qualcomm 公开安全启动资料中，它作为 REE 启动链中的 Hypervisor 镜像名称出现。','QHEE stands for Qualcomm Hypervisor Execution Environment. In Qualcomm’s public secure-boot material, it appears as the hypervisor image name in the REE boot chain.'),
    note:pair('公开资料能够证明 QHEE 的名称和启动语境，不能据此证明所有 QHEE 产品都与当前 Gunyah 源码一一对应。','Public material establishes the QHEE name and boot context. It does not prove that every QHEE product maps one-to-one to current Gunyah source.'),
    position:pair('位于 Qualcomm REE 启动链的 OS Bootloader 与更早的安全启动组件之间，具体链路由产品资料定义。','In the Qualcomm REE boot chain around the OS bootloader and earlier secure-boot components, with the exact chain defined by product documentation.'),
    diagram:{caption:pair('Qualcomm 公开安全启动资料展示的抽象加载链，QHEE 是其中一个镜像名称。','An abstract loading chain from Qualcomm public secure-boot material, where QHEE is one image name.'),nodes:[{id:'xbl',col:0,row:0,label:pair('XBL','XBL'),sub:pair('加载 / 验证','Load / verify')},{id:'qhee',col:1,row:0,label:pair('QHEE','QHEE'),sub:pair('Hypervisor image','Hypervisor image')},{id:'os',col:2,row:0,label:pair('OS bootloader','OS bootloader'),sub:pair('进入 OS','Enter OS')}],edges:[{from:'xbl',to:'qhee',kind:'control',label:pair('加载并验证','Load and verify')},{from:'qhee',to:'os',kind:'control',label:pair('交接启动','Handoff boot')} ]},
    questions:[{q:pair('为什么需要它？','Why is it named?'),a:pair('启动链需要明确记录被加载和验证的 Hypervisor 镜像，QHEE 是 Qualcomm 资料中的名称。','The boot chain needs a named hypervisor image that is loaded and authenticated. QHEE is the name used in Qualcomm material.')},{q:pair('它和 Gunyah 怎么联系？','How does it relate to Gunyah?'),a:pair('二者都属于 Qualcomm Hypervisor 资料范围，但当前公开材料没有给出适用于所有产品的一对一替代表。页面按资料语境并列。','Both belong to Qualcomm hypervisor material, but public sources do not provide a universal one-to-one replacement table. This page presents their documentation contexts separately.')},{q:pair('最容易混淆什么？','What is commonly confused?'),a:pair('QHEE 是产品/镜像名称语境，Gunyah 是公开项目和架构名称语境，不能仅凭名字判断二进制来源。','QHEE is a product/image naming context, while Gunyah is a public project and architecture context. Names alone do not identify binary provenance.')}],
    scope:pair('只采用 Qualcomm 2019 安全启动公开资料及其后 Qualcomm Linux 文档中的命名，不推断私有产品版本映射。','Uses Qualcomm’s public 2019 secure-boot material and later Qualcomm Linux naming without inferring private product-version mappings.'),
    sources:[src('Secure boot and image authentication improvements','https://www.qualcomm.com/news/onq/2019/08/secure-boot-and-image-authentication-improvements'),src('Secure boot and image authentication','https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/secure-boot-and-image-authentication-version_final.pdf')]
  }
};

const relationMaps = {
  'Type-1 hypervisor':['Guest OS','Type-1','Hardware','runs on','controls'],
  pKVM:['Host','pKVM','pVM','requests','protects'],
  Microdroid:['pVM','Microdroid','Payload','hosts','runs'],
  VMM:['VMM','Hypervisor','Guest','configures','isolates'],
  VirtIO:['Frontend','virtqueue','Backend','submits','consumes'],
  'PVM / GVM':['PVM','Hypervisor','GVM','runs on','isolates'],
  VHE:['Host OS','VHE','EL2','uses','host mode'],
  KVM:['VMM','KVM','Guest','ioctl','runs']
};
const labels = {
  'runs on':['运行于','runs on'],controls:['控制','controls'],requests:['请求','requests'],
  protects:['保护','protects'],hosts:['承载','hosts'],runs:['运行','runs'],configures:['配置','configures'],
  isolates:['隔离','isolates'],submits:['提交','submits'],consumes:['后端消费','consumed by'],
  uses:['使用','uses'],'host mode':['宿主模式','host mode'],ioctl:['ioctl','ioctl']
};
function relationDiagram(term,caption) {
  const [a,b,c,x,y] = relationMaps[term];
  const role = {
    'Guest OS':['来宾系统','Guest OS'],'Type-1':['虚拟机监控器','Hypervisor'],Hardware:['硬件','Physical resources'],
    Host:['宿主系统','Host OS'],pKVM:['内存隔离','Isolation'],pVM:['受保护虚拟机','Protected VM'],
    Microdroid:['精简系统','Guest OS'],Payload:['工作负载','App code'],VMM:['管理虚拟机','Manage VMs'],
    Hypervisor:['虚拟化','Virtualization'],Guest:['来宾','Guest VM'],Frontend:['前端','Guest driver'],
    virtqueue:['共享队列','Shared queue'],Backend:['后端','Device model'],PVM:['主虚拟机','Primary VM'],
    GVM:['来宾虚拟机','Guest VM'],'Host OS':['宿主系统','Host OS'],VHE:['宿主扩展','Host extensions'],
    EL2:['异常级','Exception level'],KVM:['内核虚拟化','Kernel virtualization']
  };
  return {caption,nodes:[a,b,c].map((id,col)=>({id,row:0,col,label:pair(id,id),sub:pair(...role[id])})),
    edges:[{from:a,to:b,kind:'relation',label:pair(...labels[x])},{from:b,to:c,kind:'relation',label:pair(...labels[y])}]};
}
const simple = (term, position, definition, note, source, scope = position) => ({
  definition,
  note,
  position,
  diagram:relationDiagram(term,definition),
  questions:[{q:pair('为什么需要它？','Why is it needed?'),a:definition},{q:pair('它和谁协作？','What does it work with?'),a:position},{q:pair('最容易混淆什么？','What is commonly confused?'),a:note}],
  scope,
  sources:[src(sourceTitleFor(source),source)]
});
const sourceTitleFor = url => ({
  [armVirt]:'Armv8-A virtualization',
  [avf]:'AVF overview',
  [avfArch]:'AVF architecture',
  [qVirt]:'Enable virtualization · Qualcomm Linux',
  [gunyah]:'Gunyah Hypervisor',
  'https://source.android.com/docs/core/virtualization/microdroid':'Microdroid',
  'https://source.android.com/docs/automotive/sdv/workstreams/core/requirements':'Guest system requirements'
}[url] || (url.includes('dolby-qualcomm') ? 'Integrating Dolby Technologies into automotive platforms' : 'Official source'));
Object.assign(termEntries, {
  type1:simple('Type-1 hypervisor',pair('独立运行在高权限级别，不依赖某个普通 OS 内核提供核心虚拟化能力。','Runs independently at a higher privilege level and does not depend on a general-purpose OS kernel for core virtualization.'),pair('它向下管理物理资源，向上服务多个 VM。','It manages physical resources below and serves multiple VMs above.'),pair('Type-1 与 Type-2 是 Hypervisor 的承载方式区别，不是安全等级的自动保证。','Type-1 and Type-2 describe hosting models, not an automatic security guarantee.'),gunyah),
  pkvm:simple('pKVM',pair('AOSP AVF 使用的 KVM-based Hypervisor，扩展 KVM 以限制 Android host 对受保护 Guest 内存的访问。','The KVM-based hypervisor used by AOSP AVF, extending KVM to restrict Android host access to protected guest memory.'),pair('它运行在 AVF 的 EL2/内核虚拟化边界，和 crosvm、pVM firmware 协作。','It sits at the AVF EL2/kernel virtualization boundary and works with crosvm and pVM firmware.'),pair('pKVM 是 Hypervisor 机制，pVM 是它承载的 Guest 环境。','pKVM is the hypervisor mechanism, while pVM is the guest environment it hosts.'),avfArch),
  microdroid:simple('Microdroid',pair('AOSP 提供的精简 Android OS，运行在 pVM 中，面向隔离执行的原生代码和必要服务。','A small AOSP Android OS running in a pVM for isolated native code and essential services.'),pair('它没有完整 Android 的 SystemServer、Zygote、图形 UI 和普通 HAL 集合。','It does not include the full Android SystemServer, Zygote, graphics UI or ordinary HAL set.'),pair('Microdroid 是 Guest OS，不是 Hypervisor，也不是完整 Android 系统。','Microdroid is a guest OS, not a hypervisor or the full Android system.'),'https://source.android.com/docs/core/virtualization/microdroid'),
  vmm:simple('VMM',pair('负责配置 VM 的虚拟 CPU、内存和虚拟设备，并通过 Hypervisor 接口启动或管理 VM 的用户态组件。','A userspace component that configures a VM’s virtual CPUs, memory and devices, and starts or manages it through hypervisor interfaces.'),pair('AOSP AVF 使用 crosvm 作为 VMM 示例，Qualcomm Linux 文档也描述 crosvm 或 QEMU 的不同路径。','AOSP AVF uses crosvm as a VMM example, while Qualcomm Linux documents crosvm or QEMU in different paths.'),pair('VMM 不等于 Hypervisor。VMM 做较高层配置，Hypervisor 承担更底层的隔离和运行控制。','A VMM is not the hypervisor. The VMM configures at a higher level, while the hypervisor enforces lower-level isolation and execution control.'),avf),
  virtio:simple('VirtIO',pair('用于向 Guest 提供标准化虚拟设备接口的机制，常通过 virtqueue 和前后端协作传输请求与数据。','A mechanism for exposing standardized virtual devices to a guest, commonly using virtqueues and frontend/backend cooperation for requests and data.'),pair('Guest 驱动是前端，宿主或 VMM 是后端，二者共享队列和约定的设备协议。','The guest driver is the frontend, while the host or VMM provides the backend through shared queues and a device protocol.'),pair('VirtIO 是虚拟设备接口，不等于共享内存本身，也不等于所有设备都必须走同一后端。','VirtIO is a virtual-device interface, not shared memory itself, and not a claim that every device uses the same backend.'),'https://source.android.com/docs/automotive/sdv/workstreams/core/requirements'),
  'pvm-vehicle':simple('PVM / GVM',pair('Qualcomm/Dolby 车载公开音频资料中的 Primary HLOS/PVM 与 Guest HLOS/GVM 分区。','The Primary HLOS/PVM and Guest HLOS/GVM split used in Qualcomm/Dolby public automotive audio material.'),pair('PVM 侧提供主机服务和 DSP 协作，GVM 侧承载 Android Audio HAL 等 Guest 组件。','The PVM side provides host services and DSP cooperation, while the GVM side hosts guest components such as Android Audio HAL.'),pair('这里的 PVM 与 Android AVF 的 pVM 不是同一个缩写语境。','This automotive PVM is a different acronym context from Android AVF pVM.'),'https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/dolby-qualcomm-white-paper.pdf'),
  vhe:simple('VHE',pair('Arm 的 Virtualization Host Extensions，允许 Linux 等 Host OS 以更接近 EL2 的方式运行虚拟化代码。','Arm Virtualization Host Extensions, allowing a host OS such as Linux to run virtualization code in an EL2-oriented mode.'),pair('它影响 Host/Guest 的执行模式和切换开销，具体是否启用取决于 CPU 与软件配置。','It affects host/guest execution mode and transition overhead, depending on CPU and software configuration.'),pair('VHE 不是一个独立 Hypervisor 产品，也不等于 Gunyah 或 pKVM。','VHE is not a standalone hypervisor product and is not equivalent to Gunyah or pKVM.'),qVirt),
  kvm:simple('KVM',pair('Linux 内核中的硬件辅助虚拟化模块，可作为 Hypervisor 能力的一部分承载 Guest。','A hardware-assisted virtualization module in the Linux kernel that can provide hypervisor capability for guests.'),pair('Qualcomm Linux 资料明确区分默认 Gunyah EL2 路径和让 Linux 从 EL2 运行的 KVM 路径。','Qualcomm Linux material distinguishes the default Gunyah-at-EL2 path from a KVM path with Linux running from EL2.'),pair('KVM 是软件实现路径，是否可用还取决于启动方式、SoC、内核配置和设备支持。','KVM is a software path whose availability also depends on boot mode, SoC, kernel configuration and device support.'),qVirt)
});
