# PicSpeak Changelog

本文件汇总了原 `docs/changelog/update-log-*.md` 的全部更新记录。新增 release 请追加到顶部，并为每条记录保留稳定锚点，供 `/updates` 的 `docPath` 和 README 链接定位。

<a id="2027-01-01-review-sharing"></a>

## 2027-01-01 - 在手机上查看大图、复制和分享点评

放大照片后，按返回键就能回到刚才读到的位置。

- 轻点建议旁的复制图标，保存单条建议。
- 点「分享点评」直接管理链接，分享页保留建议的分行。
- 原图过期后，仍可打印点评，也可以上传新照片开始下一次点评。

---

<a id="2026-12-31-mobile-upload"></a>

## 2026-12-31 - 上传中断后，无需重新选照片

网络恢复后，点「重新上传」就能重试同一张照片，也可以直接换一张。

- 小屏上也能完整看到首页的上传按钮。
- 照片无法读取时会提示换图或重新导出，报错中的请求编号可以单独复制。
- 点按即可选图，排队时会提示点评将自动开始。

---

<a id="2026-12-30-review-recovery"></a>

## 2026-12-30 - 离开等待页，也能找回点评和生图进度

在工作台、AI 创作或相应的历史页，可以查看正在处理的任务。点评耗时较长时可刷新原任务，无需重复提交。

- 保存标签、备注或更改分享设置失败时，历史列表和正在编辑的内容会留在当前页面，方便重试。
- 游客可先登录，回到原点评再点收藏。
- 分享页会显示完整构图，点照片即可放大。

---

<a id="2026-12-30-mobile-navigation"></a>

## 2026-12-30 - 手机上更容易找到额度、套餐和文章

手机顶栏的菜单现在可以直接打开额度与套餐、镜头手记，不用再滑到页面底部。首页、语言和主题也在这个菜单里。

- 还没有账号时，手机顶栏同时显示登录和注册。
- 在工作台点一下剩余次数，就能查看额度与套餐。
- 小屏手机和竖屏平板的顶栏按钮不再被裁切，手机横屏时也能点到菜单最后一项。

---

<a id="2026-12-26-checkout-recovery"></a>

## 2026-12-26 - 结账中断后可以重新购买

如果上次结账已过期，可以重新下单。切换 Pro 月付与 30 天通行证时，系统会先关闭原来尚未付款的结账页。

- 在新标签页完成付款后，可以从结果页返回发起购买的页面。
- 如果退款状态发生变化，订单页会提示需要人工核对。请勿重复付款。

---

<a id="2026-12-25-expired-photo-critiques-stay-open"></a>

## 2026-12-25 - 原图过期后，点评仍可正常查看

照片原图超过保存期限被清理后，你仍然可以打开自己的点评，查看分数和建议。页面会说明原图已过期；如需再次分析，请重新上传照片。

- 消息中心加载失败时只显示错误提示，不再同时出现“暂时没有消息”。

---

<a id="2026-12-21-checkout-and-payment-status"></a>

## 2026-12-21 - 结账与付款状态更清楚

购买 Pro 或生图积分时，点击购买即可直接进入结账页。可用的付款方式和最终金额以结账页为准。中文、英文和日文界面都能查看付款提示和兑换 Pro 激活码。

- 付款仍在确认时，请先查看账户中的套餐或积分余额，避免重复下单。
- 在新标签页确认付款后，原先打开的用量页会自动刷新同一账号的套餐和积分余额。
- 暂停新购时可继续使用已有套餐和积分。旧推广链接已改为说明和联系方式，不再接受新申请。
- 在账户页可以区分自动续费时间和一次性 Pro 的到期时间。兑换激活码前，请确认已登录要开通 Pro 的账号。

---

<a id="2026-12-10-prebuilt-language-pages"></a>

## 2026-12-10 - 三语首页、文章与更新记录预先生成

中文、英文和日文的首页、Lens Notes 与更新记录改为预先生成的页面，减少重复处理。原有链接与对应语言保持一致，评图入口仍在原来的位置。

---

<a id="2026-11-22-gallery-withdrawal"></a>

## 2026-11-22 - 移出长廊后，作品的公开点评页随即下线

把点评移出长廊后，访客再打开原来的长廊链接时将看不到点评，题材指南也会移除该样例。

- 如果作品已经被收录，搜索引擎更新搜索结果还需要一些时间。
- 如果你另外创建过分享链接，可以单独关闭它。

---

<a id="2026-11-21-pages-work-when-sign-in-is-blocked"></a>

## 2026-11-21 - 登录服务受阻时照常浏览，安全与发布更可靠

日期：2026-11-21

- 登录服务无法连接时（例如被内容拦截插件屏蔽），已登录访客仍能打开页面，并看到“登录暂时不可用”提示和重试按钮，不再出现加载失败的页面。
- 网页字体全部由 PicSpeak 自己保存和提供，发布时不再依赖外部字体服务。
- 收紧网页安全策略，浏览器错误通过 PicSpeak 自己的通道记录并去掉链接里的敏感参数；接口出错时只显示通用提示，不再带出内部错误细节。
- 只有正式主线版本才能上线，并增加服务就绪检查和后台任务排队监控，更新和故障处理更可靠。

---

<a id="2026-11-20-easier-management-and-reliable-sign-in"></a>

## 2026-11-20 - 作品管理更方便，登录与浏览更稳定

日期：2026-11-20

- 可以在详情页和历史记录中自行删除点评及生成图，确认窗口会说明对公开链接和文件保留的影响。
- 游客登录后，照片、点评和进行中的任务会完整转入账号，已受理的点评沿用提交时的额度。
- 长廊和历史图片减少重复加载，登录服务加载失败时更快显示游客入口。
- 删除账号后，作品退出长廊和公开分享。新请求日志跳过提示词、笔记等提交正文，并截断 IP 地址。

---

<a id="2026-11-19-steadier-limits-and-view-counts"></a>

## 2026-11-19 - 使用限制更稳定，文章阅读数更可信

日期：2026-11-19

- 游客的使用限制现在在所有页面上一致生效。
- 实时更新不可用时，点评等待页会降低进度查询频率。
- 文章阅读数现在同一网络每天只计一次，并忽略不存在的文章地址。
- 过期的临时记录会被自动清理。

---

<a id="2026-11-18-lighter-critique-waiting"></a>

## 2026-11-18 - 等待点评时减少对其他操作的影响

日期：2026-11-18

这次减少了查询点评进度时的后台占用。

- 长时间打开点评等待页时，进度更新占用的服务资源更少。
- 点评和生图等待期间减少重复检查，降低对其他页面操作的影响。

---

<a id="2026-11-17-clearer-request-errors"></a>

## 2026-11-17 - 无效请求的错误提示更清楚

日期：2026-11-17

- 格式损坏的照片链接和登录凭据现在会得到相应的无效凭据错误。
- 提交过大的活动数据时，服务会返回输入校验错误。

---

<a id="2026-11-17-faster-pages-and-accessibility"></a>

## 2026-11-17 - 页面打开更快，操作更顺手

日期：2026-11-17

这次减少了页面首次加载的内容，并改进了几处读屏和手机上的使用细节。

- 页面首次加载的代码更少：Lens Notes 文章和其他语言只在打开时才加载，首页示例图直接从 PicSpeak 加载。
- 上传出错时，读屏软件会播报提示，关闭按钮也更容易点到；加载中的页面能被辅助技术识别。
- 页脚徽章文字更清晰；窄屏手机上较长的步骤名称会换行显示，不再被截断。

无需任何操作。

---

<a id="2026-11-15-clearer-results-and-plain-wording"></a>

## 2026-11-15 - 点评结果、等待页和额度页更清楚

日期：2026-11-15

这次整理了点评结果页、等待页、额度页和 AI 创作页里容易让人看不明白的地方。

- 点评结果页：评分旁的小箭头不再像“分数下降”；只有一条问题时不再带“1.”编号；收藏后的提示不会把页面往下顶；大图预览改用深色背景；照片没有拍摄参数时会直接说明。
- 上传页第 2 步改名为“类型与模式”，请求摘要的字段名更直白，额度提示只在提交前出现一次。
- 点评和生图的等待页不再显示任务编号和英文状态，只有失败时才显示编号，方便你反馈问题。
- 额度页标题改为“额度与套餐”，不再显示一长串账户编号，进度条明确标注“已使用”。额度包说明更正为：Free 账户购买 credits 后仍只能使用低质量，中、高质量需要 Pro。
- AI 创作页的提示词库改为“加载更多”，滚动页面时不会再卡在列表里；生成结果页用中文显示质量档位和模型名称。
- 长廊卡片的摘要只显示观察到的问题，不再截断一整段“观察、原因、动作”；首页 Pro 卡片上的升级按钮恢复正常显示。

无需任何操作。

---

<a id="2026-11-14-navigation-and-display-fixes"></a>

## 2026-11-14 - 导航滚动时留在顶部，修正几处显示不一致

日期：2026-11-14

这次修正了几处影响日常使用的界面问题。

- 页面向下滚动时，顶部导航会留在屏幕上方，在点评结果、首页这类长页面里随时可以切换功能。
- AI 创作页会默认选中你的账户可以直接生成的质量档位。Free 账户默认是「低」，不用先改设置才能看到生成按钮；Pro 账户仍默认「中」。
- 长廊作品页的五个维度改用和点评结果页相同的名称、分数格式和颜色（中文为「感染力」），人像、街头、风景点评指南同步。
- 长廊顶部新增「排序与筛选」入口，可以直接跳到筛选区；翻页区去掉了和页码重复的「第一页」「最后页」按钮。
- 手机端底部导航在所有页面保持同一顺序；镜头手记首页的「从这里开始」改为 5 篇推荐阅读；已登录时首页不再多出一个头像按钮；点评页导出区的折叠箭头方向已修正。

无需任何操作。

---

<a id="2026-11-13-public-critique-pages-and-genre-guides"></a>

## 2026-11-13 - 长廊作品有了独立公开页面，新增人像、街头、风景点评指南

日期：2026-11-13

审核通过的长廊点评现在有自己的公开页面，可以直接打开、分享，也可能被搜索引擎收录。

- 每件长廊作品都有独立页面，展示照片、五个维度分数、优点、主要问题和下一次拍摄建议，并按点评原本的语言显示。在长廊点开作品会进入这个页面，点赞、评分反馈等完整点评视图仍可从页面上打开。
- 这些页面可能被搜索引擎收录；分享链接页面不会提交给搜索引擎。把作品移出长廊后，页面随即下线，搜索引擎清除缓存副本可能需要一段时间。投稿说明和隐私说明已同步更新。
- 新增人像、街头、风景三个题材点评页，说明每个题材下五个维度分别看什么、点评不做什么，并可以直接按该题材开始点评。
- Lens Notes 新增 7 篇文章：读懂第一份 AI 点评、曝光锐度与对焦排查、夜景与弱光、手机照片、婚礼照片、胶片照片，以及选片方法。

你需要做什么：如果不希望某件长廊作品出现在搜索结果中，可以随时把它移出长廊。

---

<a id="2026-11-13-zh-pro-one-time-pass"></a>

## 2026-11-13 - 中文 Pro 支持微信 / 支付宝，一次开通 30 天

日期：2026-11-13

在中文界面升级 Pro，现在可以用微信或支付宝付款。

- 中文 Pro 为 $3.99 一次性开通 30 天，不会自动续费；到期后可再次购买。
- 支付成功后 Pro 会自动生效，无需输入激活码。
- 已开通的月订阅不受影响，仍可在账户页管理或取消；已收到的激活码照常可以兑换。
- 英文和日文界面仍为 $3.99/月订阅。

无需任何操作。

---

<a id="2026-11-13-header-fit-and-retry-notice"></a>

## 2026-11-13 - 日文导航不再折行，自动重试时不再提示“出错”

日期：2026-11-13

修正两处容易让人误会的显示问题。

- 在 768–1279 像素宽的屏幕上（例如平板横屏或小尺寸笔记本），日文界面顶部导航不再把“ホーム”“写真講評”等标签折成两行，也不会压到 PicSpeak 标志上。所有语言的导航在这个宽度范围内都能完整放下：注册按钮在 768–1023 像素时暂时收起（可从登录窗口进入注册），“更多”菜单只显示箭头。
- 点评在自动重试时，任务页不再显示红色的“任务处理过程中发生错误”，改为中性提示：上一次尝试没有完成，系统正在自动重试，无需重新提交。只有点评最终没能完成时，才会显示错误提示。

无需任何操作。

---

<a id="2026-11-13-failed-critiques-no-charge"></a>

## 2026-11-13 - 点评没能完成时，不再扣除游客额度

日期：2026-11-13

服务端原因导致点评没能完成时，游客和注册用户一样，这次不计入点评额度。

- 游客的点评因为多次重试仍失败、等待超时或模型服务出错而没能完成时，当天和当月的个人点评额度会退还，可以马上重新发起。
- 点评失败页不再显示“死信队列”这类内部说法，改为“点评暂时没能完成”，并明确说明本次没有扣除点评额度。
- 用于防止滥用的网络限额和每分钟频率限制保持不变。

无需任何操作。

---

<a id="2026-11-12-public-pages-stay-open"></a>

## 2026-11-12 - 登录服务异常时，公开页面照常可用

日期：2026-11-12

登录服务暂时无法加载时，评图、公开点评和长廊不再被卡住。

- 登录服务加载失败时（脚本被拦截、使用内容拦截插件或网络较弱），未登录的访客可以继续以游客身份上传照片、打开公开点评，不会一直停在加载画面。
- 已登录的用户不会被悄悄切换成游客；页面会说明登录服务暂时连不上，并提供“重试”按钮，而不是提示“请检查网络连接”。
- 登录状态过期或失效时，长廊照常加载，只是暂时不显示你点过的赞。
- 公开主页有了自己的页面标题和分享预览；不存在或已关闭的主页会直接说明“找不到这个主页”，不再显示成临时故障。

无需任何操作。

---

<a id="2026-11-11-photo-first-redesign"></a>

## 2026-11-11 - 全新界面，照片成为主角

日期：2026-11-11

PicSpeak 换了一套新的外观：照片更大，评语更好读，在手机上也更顺手。

- 首页、长廊和点评结果页以照片为中心。长廊按照片原有的比例展示；点评结果页把照片、总分和最先要改的一处放在最前面。
- 新的配色与字体：浅色像相纸，深色是不刺眼的暖棕色，中文和日文标题更清晰。
- 手机上，评图、重拍、AI 创作和长廊等常用入口移到了屏幕底部，单手更容易切换。
- 照片显影、评分滚动等动效只播放一次；系统开启“减少动态效果”时不会播放。

你的照片、点评记录、额度和订阅都不受影响，无需任何操作。

---

<a id="2026-11-04-private-review-access-and-notices"></a>

## 2026-11-04 - 点评隐私与保存期限通知

日期：2026-11-04

旧请求重试也会遵守当前的点评访问权限，保存期限通知则说明后续清理的范围与时间。

- 已删除或超过可访问期限的私有点评，不会通过旧请求重试重新返回正文。
- 保存期限系统消息提供历史页入口，并标明最早处理时间；清理须在通知实际送达至少 7 天后进行。
- 公开作品、有效 Pro 和运行中的任务继续受保护，共用原图不会因一条旧点评被清理就一并删除。

清理后的点评正文不能在站内恢复，必要的账单和关联记录仍会保留。

---

<a id="2026-11-01-guest-and-pro-records"></a>

## 2026-11-01 - 游客体验与 Pro 摄影记录

日期：2026-11-01

先体验一次点评，再把照片、建议和后续拍摄记录接着用下去。

- 游客每天可免注册点评 1 次，用完后可注册 Free 继续；返回工作台时保留原来的点评设置。
- Pro 的套餐说明突出订阅期间完整的点评历史与原图保存，以及持续点评，方便回看和比较自己的照片。
- Pro 每个 UTC 自然月完成 150 次点评后，新的点评请求限为每分钟 2 次，仍可继续使用，不自动加收费用；下月恢复。

Free 额度与价格保持不变，Pro 仍不限月度总次数。

---

<a id="2026-10-31-billing-lifecycle"></a>

## 2026-10-31 - 付款与续费状态更清楚

日期：2026-10-31

账户用量页更清楚地展示付款结果和会员有效期，方便处理付款问题、确认续费安排。

- 付款失败、退款和订阅到期分别显示，方便判断是否需要更新付款方式。
- 月订阅显示下次续费时间，已取消的订阅、旧通行证和激活码显示对应有效期。
- 多笔 Pro 权益分开处理，避免一笔退款影响其他仍有效的会员权益。

价格和额度保持不变，部分退款仍需人工核对。

---

<a id="2026-10-31-plan-comparison-copy"></a>

## 2026-10-31 - Free 与 Pro 对比说明修正

日期：2026-10-31

首页、额度说明和结果页的套餐对比现在与实际权益一致。

- Free 也包含完整点评、下一次拍摄建议和复拍对比，此前部分页面把这些写成了 Pro 独有。
- Pro 的区别说明改为实际差异：点评不限月度次数、每次都可用深度模式、订阅期内保留完整历史与原图，以及优先处理。
- 常见问题中的 Free 登录方式不再限定为 Google。
- 账户用量页、常见问题、推广说明和 Pro 状态提示中的“永久历史”改为“订阅期内完整历史”：Pro 结束后适用 Free 的保存期限，此前的说法不准确。

本次修正不改变任何额度或价格，不触发公告弹窗。

---

<a id="2026-10-24-photo-applicability-and-public-retention"></a>

## 2026-10-24 - 评分适用性与公开点评保存

日期：2026-10-24

摄影评图现在会识别明确的非摄影内容，并让保持公开的点评及关联图片长期可查看。

- 插画、图标等明确的非摄影内容会提示“不适用摄影评分”，可重新上传照片，不生成摄影分数，也不计入成功评图额度；正常的黑白、极简和虚焦等摄影表达仍按照片评价。
- 有效分享链接或审核通过并可见的长廊点评会与关联图片一起保留；Free 用户可继续从历史中查看这些公开点评，不受私有历史 15 天期限影响。
- 关闭全部公开渠道后，该条点评恢复原来的私有历史期限；主动删除仍然有效，撤回公开不会让其他私有记录被公开。

本次更新不触发公告弹窗。

---

<a id="2026-10-20-gallery-and-review-cache-fixes"></a>

## 2026-10-20 - 长廊与操作恢复修复

日期：2026-10-20

减少筛选、切换语言和网络中断对点评与生图流程的影响。

- 长廊无效评分区间会在填写处提示，保留已加载作品；再次点评会匹配所选语言和照片分类，并避开已过期的 Free 私有结果。
- 点评与生图请求中断后重试会恢复同一次请求，避免重复扣额；历史列表加载下一页失败时保留结果并支持重试，切换筛选或账号时忽略旧分页结果。
- 切换语言时保留练习目标和参考图提示词，已完成点评仍可可靠打开；同一账号续期登录状态时保留上传和草稿并继续操作，退出或切换账号后隐藏原账号的私有内容；恢复登录状态时，账号页面保持一致的初始加载显示，避免首屏渲染冲突。
- 下载图片使用正确扩展名，图片放大工具可用键盘操作，手机错误页保持正常字号；公开主页、额度说明与升级入口会匹配当前账号状态。

本次修复不触发公告弹窗。

---

<a id="2026-10-19-billing-recovery-and-generation-retries"></a>

## 2026-10-19 - 订阅恢复与生图重试修复

日期：2026-10-19

改善付款问题后的订阅恢复和生图重试体验。

- 已有订阅因付款问题回到 Free 时，仍可打开订阅管理，更新付款信息。
- 避免付款消息的到达顺序阻挡已恢复订阅的 Pro 权益。
- 生图重试内容与原请求不一致时，会明确提示重新提交，避免返回不匹配的旧任务。

本次修复不触发公告弹窗。

---

<a id="2026-10-18-critique-and-draft-fixes"></a>

## 2026-10-18 - 点评重试与草稿修复

日期：2026-10-18

修复点评重试和切换语言时的意外变化，保留你的草稿与练习目标。

- 已完成点评的重试不再重复扣额。
- 切换语言时保留已经编辑或应用示例的生图提示词；未编辑的默认模板仍可随语言更新。
- 登录、注册和常用认证提示跟随站点语言显示。
- 复拍清单中的观察、原因和动作独立显示，下一次练习目标只保存动作内容。

本次修复不触发公告弹窗。

---

<a id="2026-10-15-purchased-image-credits"></a>

## 2026-10-15 - 问题修复

日期：2026-10-15

修复了一些问题，提升使用稳定性。

---

<a id="2026-10-10-gallery-browsing"></a>

## 2026-10-10 - 长廊浏览更直接

日期：2026-10-10

长廊已移除固定的精选点评卡片。直接浏览公开作品，并打开感兴趣的完整点评。

本次更新不触发公告弹窗。

---

<a id="2026-10-10-inbox-live"></a>

## 2026-10-10 - 消息中心已开放

日期：2026-10-10

登录后，你可以从顶栏铃铛或“更多 → 消息中心”查看账号消息，回看任务结果和相关状态变化。

- 点评和图片生成的完成、失败，以及额度到账和订阅变化等系统消息保持开启。
- 消息支持未读筛选、标记已读和归档；长廊点赞与产品公告默认关闭，可在通知设置中自行开启。
- 单图评分反馈继续可用，可提交“准确、偏高或偏低”，修改或撤回自己的选择。其他用户无法查看你的反馈；反馈供内部研究使用，不会直接改变本次评分。

本次更新记录不触发公告弹窗。

---

<a id="2026-10-10-critique-reading-guides"></a>

## 2026-10-10 - 从照片点评找到下一步调整

日期：2026-10-10

英文首页、公开长廊和练习文章的阅读路径已更新，帮助你判断点评是否符合拍摄意图，并选出一个值得尝试的调整。

- 英文首页补充 AI 能观察什么、哪些判断需要结合原片和拍摄意图确认，以及如何选择下一次拍摄动作。
- 长廊增加三个精选公开点评，按“画面问题、AI 建议、可以尝试的调整”展示；作品撤下或无法读取时不再展示。
- 日常练习文章优先推荐拍摄检查清单和复拍比较方法，方便继续实践。

案例中的执行动作是编辑整理的尝试清单，不代表已验证的复拍成果。本次更新不触发公告弹窗。

---

<a id="2026-10-10-inbox-score-feedback-prep"></a>

## 2026-10-10 - 评分可以反馈，站内消息准备中

日期：2026-10-10

登录用户现在可以对看到的单图总分反馈“准确、偏高或偏低”，并修改或撤回自己的判断。站内消息中心仍在准备开放。

- 评分反馈只显示本人状态，不公开他人的反馈、人数或统计，也不会直接改变分数。
- 站内消息尚未开放；开放后将支持已读、归档和通知偏好，方便回看与自己相关的进展。
- 评分反馈是可选操作；当前无需为站内消息执行任何设置。

本次更新记录不触发公告弹窗。

---

<a id="2026-10-09-gpt6-sol-review-rollout"></a>

## 2026-10-09 - Flash 快速点评，Pro 升级更强模型

日期：2026-10-09

Flash 使用 **GPT-6 Sol** 做快速点评；Pro 使用更强的 **GPT-6.1 Sol** 做深度分析，提供更完整的画面解读和改进建议。单图评分、详细点评以及原片与复拍对比均跟随所选模式。

工作台将模型说明与点评模式合并为一个选择区，选择 Flash 或 Pro 即可看到对应模型，无需分别设置。

已保存的点评和历史分数保持原样，仍显示当时实际使用的模型。进步统计仅比较评分标准和评分模型一致的记录，复拍结果继续逐轮展示同一次比较中的前后变化。

面向中文用户，自 **10 月 10 日 00:00** 起结束此前 **1.99 美元**的优惠，统一使用 Lemon Squeezy 的 **3.99 美元/月**订阅，按月自动续费，可随时取消。**现有 Pro 用户不受本次价格调整影响，已收到的激活码仍可兑换。**

---

<a id="2026-10-08-private-image-access"></a>

## 2026-10-08 - 照片读取权限保护

日期：2026-10-08

照片和生成图片通过受控、限时的方式读取，减少原始存储直链的暴露；公开长廊继续提供正常的图片浏览。

此次权限保护不会删除照片或修改已保存的点评，存储清理将另行制定保留规则。

---

<a id="2026-10-08-free-history-fifteen-days"></a>

## 2026-10-08 - Free 评图历史调整为 15 天

日期：2026-10-08

Free 用户的评图历史查看期限由 30 天调整为 15 天，从每次评图创建时起计算。

- 超过 15 天的私有评图不再提供账号内查看，现有历史记录同样适用。
- 公开作品和已有分享链接沿用原有访问规则；此次调整不会自动删除原图。
- Pro 用户继续保留永久评图历史。需要长期复盘的用户可提前保存照片和点评。

---

<a id="2026-10-08-gpt6-sol-and-pro-pricing"></a>

## 2026-10-08 - 评图模型升级与订阅价格调整公告

日期：2026-10-08

当前评图按模式提供不同模型：Flash 使用 **GPT-6 Sol** 做快速点评，Pro 使用更强的 **GPT-6.1 Sol** 做深度分析，为大家提供更有针对性的改进建议。

自 **10 月 10 日 00:00** 起结束此前 **1.99 美元**的优惠，中文 Pro 统一使用 Lemon Squeezy 的 **3.99 美元/月**订阅，按月自动续费，可随时取消。**现有 Pro 用户不受本次价格调整影响。**

感谢大家一直以来的支持。我们会继续打磨评图体验，让每一次点评都更有参考价值。

本公告仅面向中文用户。

---

<a id="2026-10-07-review-reliability-and-gallery"></a>

## 2026-10-07 - 评图与照片浏览稳定性优化

日期：2026-10-07

此维护更新已上线，优化评图、上传确认和照片浏览的稳定性。

- 并发评图的额度计算更准确，重复任务受到保护。
- 上传确认检查实际图片，避免缺失、不完整或内容不符的文件进入评图。
- 历史列表翻页保留同一时间保存的记录，详情图片恢复最多重试一次。
- 长廊榜单减少读取无关点评的开销，同时保留现有排名和展示规则。

本次维护记录不触发公告弹窗。

---

<a id="2026-10-06-photo-rubric-and-gallery-reassessment"></a>

## 2026-10-06 - 评分标准已优化，长廊 v5 评图已免费重评

日期：2026-10-06

评分更看重照片实际呈现的效果，黑白、克制色彩和有表达作用的暗部不会被自动扣分。此前，长廊里的 v5 版本评图已免费重评；这次另有 6 张风光作品按新标准更新了评分和评语，均不扣评图额度，未公开的历史评图保持原样。

前往长廊即可查看更新后的结果。

---

<a id="2026-10-06-gallery-critique-reassessment"></a>

## 2026-10-06 - 长廊里的 v5 版本评图已免费重评

日期：2026-10-06

长廊里的 v5 版本评图已使用 GPT-6 免费重评，评分和评语已更新，不扣评图额度。前往长廊即可查看最新结果。

未公开的历史评图保持原样。

---

<a id="2026-10-02-gpt6-workspace-upgrade"></a>

## 2026-10-02 - 评图全面升级 GPT-6

日期：2026-10-02

工作台新提交的单图评分、详细点评和原片/复拍对比切换到 GPT-6，上传后无需再切换旧模型。

- 工作台和复拍教练明确显示 GPT-6；首页与长廊会向未读用户展示一次升级公告，可直接进入工作台体验。
- 原片和修改版或复拍照片在同一次比较中重新评估，保留五维变化、可见依据和下一步拍摄建议。
- 已保存的点评、长廊分数和历史记录保持原样，旧复拍结果继续显示当时使用的模型。
- 进步对比继续按同一评分口径比较，避免把不同版本的分数混在一起。

---

<a id="2026-10-02-photo-scoring-quality"></a>

## 2026-10-02 - 照片评分更新，历史记录保留

日期：2026-10-02

### 这次更新

这轮照片评分更新已上线：新的评图使用更新后的评分能力，同时保留已经生成的历史结果。

- 新提交的照片使用更新后的评分能力，历史分数保持原样。
- 已保存的点评、历史记录和长廊分数保持不变，不会被批量改写。
- 进步对比只比较采用同一评分方式的记录，避免把不同口径的分数混在一起。

---

<a id="2026-09-30-workspace-gpt-review-only"></a>

## 2026-09-30 - 工作台评图统一使用 GPT-5.6

日期：2026-09-30

工作台统一使用 GPT-5.6 点评照片，上传后无需再选择评图模型。

- 工作台移除千问选项，默认使用 GPT-5.6，模型说明和请求摘要保持一致。
- 已保存的点评仍可查看，已有客户端的千问接口继续兼容。

---

<a id="2026-09-26-gallery-and-critique-clarity"></a>

## 2026-09-26 - 长廊先看作品，点评说明更清楚

日期：2026-09-26

### 这次更新

这轮界面调整已上线：长廊更快展示公开作品，点评结果与下一步操作也更容易看懂。

- 进入长廊后先看到照片；作品卡片减少装饰，保留作者、评分和打开点评的清晰入口。
- 公开点评示例的介绍更简短；手机上直接显示最需要改进的评分依据。
- 导航、筛选和操作控件更方便使用键盘与触屏，小号文字也更容易辨认。
- 长廊加载失败与“暂时没有作品”分开提示，并提供重试入口。

---

<a id="2026-09-25-gallery-actions-and-clearer-controls"></a>

## 2026-09-25 - 加入长廊更直观，按钮含义更清楚

日期：2026-09-25

### 这次更新

看完点评后的公开展示、分享和保存入口更容易找到，每个按钮的作用与当前状态也更清楚。

- “加入长廊”直接显示在照片结果旁，历史页也能直接确认加入；从长廊打开自己的作品时，管理入口仍然可见。
- 未加入、等待审核、已公开和审核未通过会分别显示对应状态与操作，不再出现“未展示”却只有不可用的“移出”按钮。
- 长廊展示与分享链接可以分别关闭；创建、复制、查看和关闭链接的入口按当前状态显示，公开范围更容易理解。
- 中英日按钮名称和提示更加一致；生成按钮不可用时说明原因，上传支持键盘操作和失败后重试，深色界面的辅助文字更易阅读。

这次调整不会自动公开任何照片。加入长廊仍需你主动确认，并在审核通过后展示；移出长廊不会关闭已有的分享链接。

---

<a id="2026-09-24-critique-organization-and-sharing"></a>

## 2026-09-24 - 点评历史、分享导出与练习体验更新

日期：2026-09-24

### 这次更新

点评和历史记录更容易找到，分享链接正常展示照片与点评，导出保留完整内容；练习从选原片、保存目标到查看每次比较结果连接起来。

### 分享、导出与结果页

- 分享链接打开照片和点评页面，之前生成的旧链接也能正常跳转；撤销后明确显示链接已失效。
- 图片卡自动生成预览，可直接保存 PNG，较长的点评也能完整展示。打印报告和 Markdown 包含优点、问题、改进建议与五维评分，不包含私人标签或备注。
- 结果页先展示照片、评分和主要问题；生成参考图、拍摄信息、备注与分享设置默认收起，分享和导出保留快捷入口。

### 历史、修改版比较与练习记录

- 历史页先显示点评或练习记录，筛选更紧凑，整理、分享、统计与推广内容默认收起。
- 修改版比较需要先在照片编辑器中修改，再上传新文件与原片对比；重新拍摄也使用新照片，不再默认拿同一张原图重复点评。
- 练习入口已恢复。可以从已有点评选原片，使用建议、模板或自行填写目标，保存后再上传修改版或重拍照片；还没有点评时会先引导完成第一张评图。
- 保存的目标、每次尝试和比较结果归入同一条练习记录。结果页可以直接返回这次练习，练习页可以回看结果或继续下一次尝试。

### 点评后的整理与浏览

私人标签、备注和搜索用于整理自己的点评；图库支持列数、紧凑模式、缩放、上下篇切换和近期作品。分享链接可独立撤销，公开主页可自行选择展示内容。

---

<a id="2026-09-23-critique-practice-and-sharing"></a>

## 2026-09-23 - 准备中：点评后的整理、复拍与分享

日期：2026-09-23

### 这次更新

这轮更新仍把上传评图放在第一入口，并把点评后的整理、复拍和分享动作接到同一条路径里；当前状态为准备中。

- 上传照片开始评图仍是首要动作；看完点评后，可以保存一个练习目标，并用下一张复拍结果对照证据。
- 私人标签、备注和练习日志档案会放在一起，方便找回某次点评、目标和尝试记录。
- 图库会加入列数、紧凑模式、缩放、前后篇切换和近期作品入口，方便连续浏览作品。
- 分享可单独撤销；公开主页可自行选择展示内容；图片卡和打印摘要用于保存或交给别人看。

---

<a id="2026-09-14-multilingual-experience-consistency"></a>

## 2026-09-14 - 中英日体验更一致

日期：2026-09-14

### 这次更新

语言选择现在会更完整地贯穿页面、错误提示、创作与支付流程，减少使用过程中突然混入其他语言的情况。

- 首次访问会参考浏览器语言，切换后的语言会继续用于首页、长廊、更新记录、提示词案例和公开说明页面。
- 上传、点评、任务失败和生成失败会显示当前语言的说明，并保留请求编号，方便需要时联系支持。
- 照片历史、生成详情、激活码、按钮说明和读屏标签补齐中英日文案。
- 提示词案例会标明原始语言或本地化适配版本；生成和结账流程也会继续使用当前语言。

---

<a id="2026-09-08-evidence-based-scoring"></a>

## 2026-09-08 - 高分更有依据，进步对比更清楚

日期：2026-09-08

### 这次更新

高分更重视照片本身的完成度，前后进步的比较也更清楚。

- 高分判断会再次核对构图、光线和表达的实际效果，同时保留成立的剪影、留白、黑白等风格。
- 进步统计按相同评分标准比较，不把不同标准的旧分数直接混算。
- 新标准的评价标签与实际分档一致，7 分段不会提前显示成 8 分段。
- 已保存的点评和长廊作品分数保持原状，本次不批量重评。

---

<a id="2026-09-06-gallery-free-reassessment"></a>

## 2026-09-06 - 长廊作品已完成免费重评

日期：2026-09-06

### 这次更新

影像长廊的 64 件作品已按新评图标准完成免费重评，分数与评语均已更新。

- 这次重评不扣除账户评图额度，无需自行提交或付费。
- 作品链接、点赞和收录时间保持不变，可直接回到长廊查看更新后的结果。
- 评分更关注照片实际表达，评语围绕具体画面细节提出建议，同时保留作品已有的长处。
- 长廊翻页保持稳定顺序，避免在两页交界处重复显示同一件作品。

---

<a id="2026-09-06-image-led-critiques"></a>

## 2026-09-06 - 更懂照片表达的评图

日期：2026-09-06

### 这次更新

评图更重视画面实际表达，让不同风格的照片得到更贴合自身特点的反馈。

- 剪影、留白、黑白和安静的画面，会结合其实际效果评价，不再一律要求明亮、锐利或鲜艳。
- 优点、问题和建议围绕同一组画面细节展开，建议更注重保留照片已有的长处。
- 评语生成中断后会保留已完成的评分，重试时保持分数一致；失败不会扣除评图额度。
- 长廊旧作品暂时保留原结果，免费统一重评将在真实链路验证通过后进行，完成后另行公告。

---

<a id="2026-09-01-review-generation-reliability"></a>

## 2026-09-01 - Review consistency and generation reliability

日期：2026-09-01

### 概览

这次更新统一了普通点评的数值评分来源，同时补强公开结果隐私、生图额度预留、worker 并发、对象存储补偿和 analytics 因果口径。首页新增一次性更新弹窗，直接复用三语 Updates 数据展示最新 release。

- 普通点评统一使用一个官方 GPT scorer；Qwen / GPT 选择只决定文字反馈，不再改变五维分数。
- provider 返回的具体模型 ID 继续写入 review provenance 供审计，但不再要求额外配置 model-version 环境变量，也不作为正常调用门槛。
- 公开分享与非 owner review 不再返回 EXIF、内部 task ID、标签、备注或管理状态。
- 生图额度增加 `held -> consumed|released` 预留生命周期，并在账户额度页显示处理中预留。
- generation claim、worker lease、对象上传补偿、request/terminal analytics outbox 和跨日 cohort 均增加并发与 PostgreSQL 回归覆盖。

### 首页更新弹窗

- 首页读取 `updates-data` 中的最新三语 release，展示标题、摘要和重点条目。
- 每个 release ID 在同一浏览器只自动出现一次；关闭、按 Escape 或打开完整更新页都会记录已读。
- 弹窗遵循 PicSpeak 现有暖金色编辑风格，支持键盘焦点、背景滚动锁定和 reduced-motion。

### 数据库与验证

- Alembic head 更新为 `20260901_0006`，为 generation request/terminal outbox marker 增加 partial indexes。
- 临时 PostgreSQL 完整后端测试通过：274 tests 与 17 subtests。
- 前端 143 tests、lint、typecheck 和 116/116 production build 通过。
- 独立代码复审无 actionable finding；独立架构复审为 `CLEAR`。

---

<a id="2026-08-20-gpt56-luna-xhigh"></a>

## 2026-08-20 - 摄影点评与复拍分析升级

日期：2026-08-20

### 概览

该版本将单图点评和原片与复拍比较升级至当时的 GPT-5.6 模型。保存的结果保留实际使用的模型记录。当前版本按模式区分：Flash 使用 GPT-6 Sol 做快速点评，Pro 使用更强的 GPT-6.1 Sol 做深度分析。

- 导航栏中的 `Terra` 小标识改为 `5.6`，中、英、日三语 Retake Coach 文案不再把产品品牌绑定到具体 tier。
- 当时的单图点评与复拍分析使用 GPT-5.6 Luna，保留图片输入和结构化结果。
- 旧客户端在部署过渡期仍提交普通单图 `gpt-5.5` 或复拍 `gpt-5.6-terra` 时，后端都会归一化到 Luna；历史排队任务仍能进入 OpenAI 路径。
- 使用记录改为保存 OpenAI 响应返回的真实模型名称，不再复制客户端路由标签。
- Build Week、历史 Blog 与旧 release 条目继续保留当时真实使用 Terra 的记录，不回写历史。

### OpenAI 模型契约

- OpenAI 官方模型目录确认 `gpt-5.6-luna` 支持图像输入、Responses API 和 Structured Outputs。
- 官方迁移文档与模型目录核对完成，单图和复拍分析保留兼容的请求格式。
- 本地兼容网关的 `/models` 接口返回 HTTP 200，并明确列出 `gpt-5.5`、`gpt-5.6-sol`、`gpt-5.6-terra` 与 `gpt-5.6-luna`；未执行收费的真实图片推理。

### 产品标识与文档同步

- Header 小标识显示 `5.6`，普通单图模型卡片、Retake 入口、工作台、对比结果和首页回访入口统一显示 `GPT-5.6`。
- 工作台 Qwen 模型卡片与请求摘要显示由 `Qwen 3.5` 改为 `Qwen 3.7`；本次只改前端标签，后端仍使用 DashScope 的 `qwen3.5-flash / qwen3.5-plus`，不把显示变更误记为实际模型迁移。
- `README.md`、`README.zh-CN.md` 和 `CLAUDE.md` 记录当时的 GPT-5.6 模型配置，同时明确 Build Week 初版曾使用 Terra。
- `/updates` 三语记录和首页更新提示同步到本次迁移；历史三语更新记录与 Blog 正文保持不变。

### 影响文件

#### 后端

- `backend/app/core/config.py`
- `backend/app/schemas.py`
- `backend/app/api/routers/review_create.py`
- `backend/app/services/ai.py`
- `backend/app/services/retake_comparison.py`
- `backend/app/services/review_task_processor.py`
- `backend/.env.example`
- `backend/tests/{test_settings_defaults,test_openai_photo_review,test_retake_comparison,test_retake_review_contract}.py`

#### 前端

- `frontend/src/components/layout/Header.tsx`
- `frontend/src/app/workspace/page.tsx`
- `frontend/src/features/workspace/components/ReviewModelPicker.tsx`
- `frontend/src/features/reviews/components/RetakeComparisonPanel.tsx`
- `frontend/src/features/workspace/workspaceTaskFlow.ts`
- `frontend/src/lib/{types,retake-coach-copy,content-conversion}.ts`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/retake-coach.test.ts`

#### 文档

- `README.md`
- `README.zh-CN.md`
- `CLAUDE.md`
- `docs/changelog/CHANGELOG.md`
- 外部 `PicSpeak/09 - Changelog/Update Logs/CHANGELOG.md`

### 验证

- OpenAI 官方文档核对 `gpt-5.6-luna`、图像输入、Responses API 与 Structured Outputs 支持。
- `cd backend && ../.venv/Scripts/python.exe -m pytest tests/test_settings_defaults.py tests/test_retake_review_contract.py tests/test_openai_photo_review.py tests/test_retake_comparison.py -q` 通过，33 / 33 tests passed。
- `cd frontend && node --test test/retake-coach.test.ts` 通过，7 / 7 tests passed。
- `cd backend && ../.venv/Scripts/python.exe -m pytest tests -q` 通过，212 tests 与 11 subtests passed。
- `cd frontend && npm test` 通过，143 / 143 tests passed；`npm run typecheck` 与 `npm run lint` 通过。
- `cd frontend && npm run build` 通过，116 个页面完成 production build；`npm run test:production-blog` 通过，11 / 11 production HTTP scenarios passed。
- Playwright 在本地 `/retake` 实际 DOM 中确认导航显示 `Retake Coach 5.6`，页面显示 `GPT-5.6 Retake Coach` 与 `Powered by GPT-5.6`，并更新 README Retake 截图。
- Qwen 3.7 前端标签回归测试先在旧实现上失败，修改后目标测试 7 / 7、完整前端测试 143 / 143、typecheck、lint 与 116 页 production build 均通过；本地后端未运行，因此浏览器上传未进入模型选择阶段。
- 本地兼容网关模型目录请求返回 HTTP 200 并列出 `gpt-5.6-luna`；未执行收费的真实图片推理。

---

<a id="2026-08-09-seo-geo-authority-discovery"></a>

## 2026-08-09 - SEO GEO authority and discovery hardening

日期：2026-08-09

### 概览

这次更新根据彼此独立的传统 SEO 与 GEO 审计，修复了会影响搜索抓取、SERP 呈现、AI 引用、页面实体识别和内容可信度的跨层问题，并用真实 production server 与 50 页爬取锁定 metadata、H1、路由、Schema、缓存和 sitemap 行为。

- 未知一级路径、非法 Blog/Prompt slug 和静态页非法子路径现在会在流式渲染前返回真实 `404`，不再生成 `200` 软 404。
- 页面 title 不再重复追加品牌，英文 Blog 使用简洁 SEO title/description，`/generate` 与公开 Demo 保持单一服务端 H1。
- Retake Coach 现在是具有 canonical、sitemap、public cache 与页面 Schema 的可索引产品页；旧 Demo Review ID 永久跳转到唯一 canonical 示例；AI Markdown mirrors 则以 `noindex, follow` 和 canonical HTTP Link 避免传统搜索重复收录。
- 首页 JSON-LD 改为服务端输出；FAQ 只属于首页，Blog/Updates 不再继承错误 Schema，并新增稳定的 Organization/WebSite/Person 实体关系。
- 普通 sitemap 移除非 canonical 根 URL 与虚假当前时间，News sitemap 只保留两天内更新，IndexNow 覆盖三语 Blog、Prompt、Updates 与 trust/legal 叶子 URL。
- 新增 Editorial & Corrections Policy，扩充作者方法论、Blog byline/来源/JSON-LD citation、Prompt 来源边界，以及 AI markdown/llms.txt trust metadata。
- Footer 外部徽章去重，robots 移除统一 crawl-delay，安全响应增加 `X-Frame-Options: DENY`。

### 抓取、路由与新鲜度

- `app-route-roots.ts` 维护公开 route、Blog slug 与 Prompt ID 的轻量 manifest；proxy 对未知公共路径返回带 `noindex` 的 404，内容集合测试防止 manifest 漂移。
- `[locale]`、Blog 与 Prompt 静态参数收紧，生产回归覆盖 `/sitemap_index.xml`、随机路径、非法文章、非法 Prompt 和非法静态子路径。
- 普通 sitemap 只提交 canonical URL，已知内容使用真实更新时间；Editorial Policy 成为可发现页面。
- News sitemap 对最新更新执行精确两日窗口过滤，超龄时保留合法空 `urlset`；普通 Updates URL 不受影响。
- IndexNow 默认提交集合由 hub 扩展到真实叶子页面，执行同源去重并限制为协议允许的 10,000 URL。

### 传统 SEO 页面与搜索呈现

- 根 layout 只统一追加一次 `PicSpeak` 品牌；首页、Affiliate、Gallery、Review、Prompt 与 Lens Notes metadata 删除重复品牌和过长搜索标题。
- 7 篇英文 Lens Notes 可为搜索结果使用独立简洁 title；过长 description 与 Retake description 已收短，而可见文章标题和正文保持自然表达。
- `/generate` 的隐藏 SEO heading 改为 H2，公开 Demo 由服务器输出说明性 H1；Review 客户端结果标题按公开/私有边界选择 H2 或 H1。
- Header、Marketing Header、Footer 使用当前 locale 首页 canonical；Footer 全站增加本地化 Updates 链接，Gallery 增加指向完整公开点评示例的可爬取链接。
- 91 个 sitemap URL 中抽取 50 页进行最终爬取：全部为 200、indexable、public cache、单一 H1，title/description/canonical/OG/Twitter/lang 完整，0 个重复 title/description，0 个缺失 alt。

### Schema、内容信任与 AI 引用

- 新的服务端 `HomeStructuredData` 输出 Organization、SoftwareApplication、WebSite、Person、SoftwareSourceCode、FAQPage 和 BreadcrumbList；locale layout 不再向全部子页注入首页图谱。
- Updates 输出 `CollectionPage + ItemList`；Privacy、Terms、Affiliate 与 Editorial Policy 输出事实可验证的 WebPage；Gallery、Prompt、Author 和公开 Review 补齐页面级面包屑。
- 作者页增加 300+ 词的方法论与编辑职责，Person 关联 `knowsAbout`、`worksFor`、`publishingPrinciples` 和公开身份链接。
- 每篇 Lens Notes 至少关联两个来源目标，页面显示作者、编辑政策和来源区，BlogPosting 同步输出 `citation`。
- Prompt 详情明确原始作者/来源、PicSpeak 适配边界与展示图 provenance；AI markdown 和 llms.txt 增加作者、来源、review date、policy 和引用边界。
- Blog index、Gallery、Demo Review 与 Prompt 统一关联稳定 Organization/WebSite/Collection ID；AI Create 删除页面未展示的付费 Offer，只保留可见且可证明的免费 Offer。

### 首页更新记录同步

- `/updates` 中、英、日三语数据新增本条记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-08-09-seo-geo-authority-discovery`。
- 首页联系区三语“更新记录”提示同步到本次 SEO/GEO 权威度与发现能力加固。
- `README.md`、`README.zh-CN.md` 的最新 changelog 链接同步到本条锚点。
- 外部 Update Logs 目录同步仓库内统一 changelog 与 workflow 镜像，并执行 SHA-256 一致性校验。

### 影响文件

#### 前端

- `frontend/src/proxy.ts`
- `frontend/next.config.mjs`
- `frontend/src/app/{page,[locale],updates,privacy,terms,affiliate,editorial-policy,author,gallery,generate,reviews,sitemap,robots}/`
- `frontend/src/components/{gallery,generation,home,layout,marketing}/`
- `frontend/src/lib/{app-route-roots,home-structured-data,seo,site,news-sitemap,blog-data,blog-references,ai-markdown,llms,demo-review,gallery-schema,gallery-seo-copy}.ts`
- `frontend/src/content/blog/en.json`
- `frontend/src/content/generation/prompt-examples.ts`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/scripts/submit-indexnow.mjs`
- `frontend/public/llms.txt`
- `frontend/test/`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `docs/changelog/CHANGELOG_WORKFLOW.md`
- `CLAUDE.md`
- `README.md`
- `README.zh-CN.md`
- 外部 `PicSpeak/07 - Analytics/2026-08-09 GEO-SEO 全面审计与优化报告.md`
- 外部 `PicSpeak/09 - Changelog/Update Logs/{CHANGELOG.md,CHANGELOG_WORKFLOW.md}`

### 验证

- `cd frontend && npm run typecheck` 通过。
- `cd frontend && npm run lint` 通过。
- `cd frontend && npm test` 通过，142 / 142 tests passed。
- `cd frontend && npm run build` 通过，116 个页面完成 production build 页面数据与静态生成。
- `cd frontend && npm run test:production-blog` 通过，11 / 11 production HTTP scenarios passed。
- 最终 production crawl 从 91 个 sitemap URL 抽取 50 页，传统 SEO 契约 50 / 50 通过，并成功解析 151 个 JSON-LD 节点。
- `./.venv/Scripts/python.exe -m pytest backend/tests` 通过，208 / 208 tests passed。
- `git diff --check` 通过。
- 仓库 changelog 与外部 Update Logs 镜像执行 SHA-256 一致性校验。

---

<a id="2026-07-31-blog-locale-routing-cache-hardening"></a>

## 2026-07-31 - blog locale routing and cache hardening

日期：2026-07-31

### 概览

这次更新修复了最新一轮代码深度审查发现的 Blog 多语言缓存、请求语言信任边界、Open Graph 图片、sitemap 新鲜度和编辑排序耦合问题。

- 无语言前缀的 `/blog` 与 `/blog/[slug]` 不再直接输出随 Cookie 变化的可索引 HTML，而是通过 `307` 临时跳转进入唯一、稳定的语言前缀 URL。
- 跳转响应明确使用 `private, no-store`，查询参数保持不变；`/zh`、`/en`、`/ja` Blog 正式路由仍可按 URL 安全共享缓存。
- 代理会先移除外部传入的 `x-picspeak-locale`，并且只接受路径或 Cookie 中精确匹配的 `zh`、`en`、`ja`。
- Blog 正文、canonical、Open Graph 与 Twitter 图片现在统一由语言前缀路由负责，删除会强制生成英文卡片的无前缀 OG 处理器。
- 普通 sitemap 不再提交只负责跳转的 Blog 别名，Blog `x-default` 统一指向英文正式 URL。
- Marketing Header 和 IndexNow 默认提交列表直接使用语言前缀 Blog URL，不再主动制造一次别名跳转。
- 普通 sitemap 与 News sitemap 复用同一个最新产品更新日期，避免同一更新页出现冲突的 `lastmod`。
- 精选文章与“从这里开始”顺序改为显式编辑配置；`updatedAt` 只负责全部文章的新鲜度排序和 SEO 修改时间。

### 路由、缓存与信任边界

- `frontend/src/lib/locale.ts` 新增可独立测试的路径语言解析、严格请求语言解析和 Blog 别名目标构造函数。
- `frontend/src/proxy.ts` 对无前缀 Blog 入口执行语言跳转，保留原查询字符串，并阻止伪造或非精确语言值进入内部请求头。
- `frontend/next.config.mjs` 移除 `/blog` 与 `/blog/:slug*` 的公共共享缓存规则，只保留语言前缀 Blog 页面的公共缓存。
- 无前缀页面文件保留英文跳转作为中间件绕过时的确定性兜底，不再复制正文和 metadata 生成逻辑。

### SEO、内容排序与数据一致性

- 删除 `frontend/src/app/blog/[slug]/opengraph-image.tsx`；文章的 Open Graph 与 Twitter metadata 都指向 `/{locale}/blog/{slug}/opengraph-image`。
- `frontend/src/app/sitemap.ts` 删除无前缀 Blog 条目，所有 Blog hreflang 组的 `x-default` 改为 `/en/blog` 或对应英文文章。
- `frontend/src/lib/updates-data.ts` 提供统一的最新更新选择器，普通 sitemap 与 News sitemap 不再分别维护日期。
- `frontend/src/lib/blog-data.ts` 分离“按更新时间排序”“精选文章”“入门阅读顺序”三类选择器，避免文字修订意外改变编辑推荐。

### 回归覆盖与文档同步

- 新增生产构建 HTTP 回归测试，覆盖语言 Cookie、伪造请求头、查询参数保持、私有跳转缓存、文档语言、canonical、社交图片和 sitemap。
- 生产回归测试为干净 CI 环境注入安全的本地 API 占位地址，并在服务端错误时优先输出进程日志，避免依赖开发机 `.env.local` 或被超长错误页掩盖根因。
- CI 在前端生产构建后执行 `npm run test:production-blog`，保证真实 `next start` 边界持续受保护。
- 快速单元测试新增严格语言解析、公共缓存边界、Blog 编辑排序和更新日期单一来源契约。
- 修正 2026-07-28 更新记录中把无前缀入口描述为直接动态渲染的错误；构建摘要仍因 `generateStaticParams` 标记语言前缀 Blog 为 `●`，但实际 `prerender-manifest` 没有 Blog 条目，因此文档不再把摘要标记等同于可复用的预渲染产物。
- `README.md`、`README.zh-CN.md`、三语 `/updates` 数据、首页更新提示、外部项目入口、SEO/GEO 审计和外部 changelog 镜像同步更新。

### 影响文件

#### 前端

- `frontend/src/proxy.ts`
- `frontend/next.config.mjs`
- `frontend/src/lib/locale.ts`
- `frontend/src/lib/blog-data.ts`
- `frontend/src/lib/updates-data.ts`
- `frontend/src/lib/news-sitemap.ts`
- `frontend/src/app/sitemap.ts`
- `frontend/src/app/blog/page.tsx`
- `frontend/src/app/blog/[slug]/page.tsx`
- `frontend/src/app/[locale]/blog/BlogIndexPageContent.tsx`
- `frontend/src/app/[locale]/blog/[slug]/page.tsx`
- `frontend/src/components/home/HomeContactSection.tsx`
- `frontend/src/components/layout/MarketingHeader.tsx`
- `frontend/scripts/submit-indexnow.mjs`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/blog-routing.production.test.mjs`
- `frontend/test/{locale-default,blog-content,content-bundles,security-headers,seo-assets}.test.ts`
- `frontend/test/{design-contracts,indexnow}.test.ts`

#### CI

- `.github/workflows/ci.yml`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`
- 外部 `PicSpeak/10 - Reviews/PicSpeak 最新代码深度审查与修复报告 2026-07-31.md`
- 外部 `PicSpeak/07 - Analytics/2026-05-27 GEO-SEO 全面审查报告.md`
- 外部 `PicSpeak/PicSpeak.md`

### 验证

- `cd frontend && npm test`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build`
- `cd frontend && npm run test:production-blog`
- `git diff --check`
- 仓库 changelog 与外部 Update Logs 镜像执行 SHA-256 一致性校验

---

<a id="2026-07-28-lens-notes-i18n-update-visibility"></a>

## 2026-07-28 - lens notes i18n and update visibility

日期：2026-07-28

### 概览

这次更新修复了“导航语言已经切换，但镜头手记仍显示英文”的多语言断层，并让两篇刚完成内容升级的摄影练习文章在列表中清楚可见。

- 无语言前缀的 `/blog` 与 `/blog/[slug]` 会读取精确匹配的请求语言，并跳转到同一语言的稳定前缀 URL；正文、metadata、canonical 与社交预览由目标路由统一输出。
- 中文与日文镜头手记移除 `Starter posts`、`Featured Article`、`Next Step` 等残留英文界面标签。
- 《为什么 AI 摄影点评要变成「拍—评—复拍—比较」的日常练习》和《拍照后不知道怎么改？把照片反馈翻译成下一次拍摄清单》完成中、英、日三语内容升级。
- 列表按 `updatedAt` 倒序排列，两篇更新文章位于前两位，并显示本地化的“更新于 / Updated / 更新”日期。
- 正式的 `/zh`、`/en`、`/ja` Blog 路由是本地化正文和 metadata 的唯一所有者；无前缀入口只负责私有临时跳转，避免共享缓存与 canonical 随 Cookie 改变。

### 多语言路由与页面文案

- 中间件从精确路径或 Cookie 解析语言，移除外部伪造的 `x-picspeak-locale`，再把无前缀 Blog 入口跳转到语言前缀路由。
- 默认列表与文章页面只保留确定性的英文跳转兜底，不再复制本地化正文、metadata 或 Open Graph 的所有权。
- 中文界面统一使用“镜头手记、入门文章、核心主题、内容方向、精选文章、下一步、相关文章”等标签。
- 日文界面统一使用“レンズノート、入門記事、主なテーマ、注目の記事、次のステップ、関連記事”等标签。
- 回归测试锁定无前缀路由的私有跳转、严格语言解析、三语更新时间、中文/日文界面标签及 Blog 服务端渲染边界。

### 两篇文章更新与可见性

- 日常 AI 点评文章改为完整的“原片 → 目标 → 复拍 → 比较”训练闭环，补充可观察成功条件、同口径重评和不可比结果处理。
- 反馈清单文章补充“现场动作 + 成功条件 + 配对复拍证据”的验证方法，并说明 Retake Coach 的五维比较与服务端确定性分差。
- 两篇文章保留原 slug 和既有 SEO 链接，`updatedAt` 统一为 `2026-07-27`，阅读时长更新为约 6 分钟。
- 全部文章列表按 `updatedAt` 展示新鲜内容并明确标记更新时间；精选区和入门列表使用独立的编辑顺序，避免后续小修订改变推荐结构。

### 首页更新记录同步

- `/updates` 中、英、日三语数据新增本条记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-07-28-lens-notes-i18n-update-visibility`。
- 首页联系区三语“更新记录”提示同步到镜头手记多语言与文章更新可见性修复。
- `README.md` 与 `README.zh-CN.md` 的最新 changelog 链接同步到本条锚点。
- 外部 Update Logs 目录同步仓库内统一 changelog 与 workflow 镜像。

### 影响文件

#### 前端

- `frontend/src/app/blog/page.tsx`
- `frontend/src/app/blog/[slug]/page.tsx`
- `frontend/src/app/[locale]/blog/BlogIndexPageContent.tsx`
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx`
- `frontend/src/content/blog/{zh,en,ja}.json`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/blog-data.ts`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/blog-content.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`

### 验证

- `cd frontend && node --test test/content-bundles.test.ts test/blog-content.test.ts` 通过，10 / 10 tests passed，覆盖三语更新 ID、changelog 锚点、日期倒序与 Blog 内容。
- `cd frontend && npm run typecheck` 通过。
- `cd frontend && npm run lint` 通过。
- `cd frontend && npm run build` 通过；正式三语 Blog 路由保持稳定语言 URL，无前缀 Blog 列表与详情由中间件按请求语言跳转。
- Playwright 在 production build 下验证中文、英文、日文 `/blog`，以及中文 `/blog/[slug]` 的 title、正文、排序与更新时间。
- `cd frontend && npm test` 已执行，113 / 115 tests passed；`design-contracts.test.ts` 与 `workspace-task-flow.test.ts` 仍因既有 Windows 路径规范化问题失败，与本次 Blog 改动无关。
- `git diff --check` 通过。

---

<a id="2026-07-18-frontend-coach-toolbench-redesign"></a>

## 2026-07-18 - frontend coach toolbench redesign

日期：2026-07-18

### 概览

这次更新把 PicSpeak 前端统一为“专业摄影教练 × 高效 AI 工具”的产品体验，并把首页、上传点评、结果阅读、复拍比较和 AI 参考图生成串成一条清晰的摄影练习链路。

- 首页以真实点评产物说明价值，主行动收敛为开始点评，并把 Retake / AI Create 放到后续练习路径。
- Workspace 重构为 `Image -> Intent & settings -> Submit` 三阶段任务流，Review 按照片、结果、最强发现、下一步行动组织首屏阅读顺序。
- Retake Coach 明确展示 `Original -> Target -> Retake -> Compare`，AI Create 改为以 prompt、设置、积分成本和生成行动为核心的工具台。
- Gallery、Account、Blog、Updates、任务状态页和生成结果页统一使用新的面板、间距、操作层级和响应式规则。
- 全局补强色彩对比、减少动效、sticky header、弹窗焦点管理、Portal 操作可访问性和归因连续性，并新增契约测试锁定关键行为。

### 设计系统与首页

- 新增根目录 `DESIGN.md`，定义暖色摄影编辑风格、语义色、圆角、阴影、布局宽度、主次操作和减少动效规则。
- 全局背景移除通用紫色/青色 AI 光晕与星点，改为更克制的暖色摄影光感。
- 首页首屏加入照片、总分、五维评分、优势和可执行建议组成的点评产物，并补充连续改进链路。
- 登录、注册与结账 Portal slot 保持在辅助技术树中，避免关键操作可聚焦但无法被屏幕阅读器识别。

### 点评、复拍与生成工作流

- Workspace 将图片准备、点评意图/模型/类型设置和最终提交拆成可见阶段，同时保留额度、来源点评、幂等键和任务路由。
- Review 新增确定性的下一步行动面板，继续支持上传新一轮、进入 Retake 和生成参考图；内部跳转为桌面与移动 sticky header 预留滚动偏移。
- Retake 对进步、退步、持平和不可比状态增加非颜色文字标签，继续使用同一来源链聚合比较结果。
- AI Create 把预计积分成本和生成行动提前，任务页与结果页强化等待、处理、成功、失败、下载、复用和回到复拍的层级。

### 支撑页面、归因与无障碍

- Gallery 保留一个服务端可见 H1，主 CTA 延续 `gallery` 归因 query、`markProductAttributionSource` 和 `content_workspace_clicked`。
- Gallery 登录弹窗与 Billing Contact 弹窗补齐 `role="dialog"`、`aria-modal`、焦点陷阱、Escape 关闭和关闭后焦点恢复。
- Header 从覆盖页面的 fixed 布局改为正常文档流中的 sticky 导航，并清理各路由遗留的 `pt-14` 顶部补偿。
- ScoreRing 改为主题感知；评分、趋势和任务状态增加文字/结构表达，不再只依赖颜色。

### 行为连续性与回归保护

- 保留首页 `content_workspace_clicked`、Workspace `start_review_clicked` / `review_requested`、Review `next_shoot_action_clicked` 和 Generate 全套事件。
- 保留 `source_review_id`、workspace attribution query、review/generation idempotency、额度检查及 task/detail 路由。
- 新增设计契约、Workspace 任务流、Review 核心循环和 Generate 行为契约测试，防止后续视觉重构误删参数、事件或目的地。

### 首页更新记录同步

- `/updates` 中、英、日三语数据新增本条记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-07-18-frontend-coach-toolbench-redesign`。
- 首页联系区三语“更新记录”提示同步到本次摄影教练式前端与核心工作流重构。
- `README.md`、`README.zh-CN.md` 的最新 changelog 链接同步到本条锚点，并加入 `DESIGN.md` 入口。
- `CLAUDE.md` 补充 `DESIGN.md` 作为前端产品与 UI 决策基线的维护约束。

### 影响文件

#### 前端

- `frontend/src/app/{workspace,reviews,retake,generate,generation-tasks,generations,gallery,account}/`
- `frontend/src/components/{home,layout,gallery,account,marketing,ui}/`
- `frontend/src/features/{workspace,reviews,generations}/`
- `frontend/src/app/globals.css`
- `frontend/tailwind.config.ts`
- `frontend/test/{design-contracts,review-core-loop,workspace-task-flow}.test.ts`
- `frontend/src/features/generations/generation-contracts.test.ts`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`

#### 文档

- `DESIGN.md`
- `README.md`
- `README.zh-CN.md`
- `CLAUDE.md`
- `docs/changelog/CHANGELOG.md`

### 验证

- `cd frontend && npm run typecheck` 通过。
- `cd frontend && npm run lint` 通过。
- `cd frontend && node --test test/*.test.ts` 通过，108 / 108 tests passed。
- `cd frontend && npm run build` 通过，生成 121 / 121 个静态页面。
- `git diff --check` 通过。
- Playwright 抽查首页、Workspace、Retake、AI Create、Gallery 和 Account Usage 的 1440px / 390px 布局；本地后端未启动，因此 Review 真实数据链路和额度/历史接口未作为端到端通过项。

---

<a id="2026-07-17-gpt56-retake-coach"></a>

## 2026-07-17 - GPT-5.6 Terra retake coach

日期：2026-07-17

### 概览

这次更新把原有的单张照片点评扩展成可审计的“原片 -> 复拍 -> 对比 -> 下一轮行动”练习闭环，并把普通点评与复拍对比的模型选择明确分开。

- 新增独立 `/retake` 入口，用户可以从已完成点评中选择原片，再上传复拍照片进入配对分析。
- Retake Coach 在同一次 GPT-5.6 Terra Responses API 请求中重新评估原片与复拍，后端确定性计算五个维度和总分的变化。
- 普通点评新增 Qwen 3.5 / GPT-5.5 显式选择；`retake_compare` 始终固定使用 GPT-5.6 Terra，避免模型路径混淆。
- 对比结果包含可见证据、下一轮拍摄动作、可验证成功条件和 GPT Image 2 视觉参考提示词，并沿现有 Review 链持久化。
- Build Week 基线、贡献日志、演示脚本、评委测试说明与脱敏在线调用证据一并纳入仓库。

### 可衡量的复拍进步

- `/retake` 页面先选择一条已完成的来源点评，再把 `source_review_id`、目标维度和复拍上下文带入工作台。
- `analysis_type=retake_compare` 会把原片与复拍图放进同一请求，由 GPT-5.6 Terra 在统一评分口径下返回五维 before / after 分数、可见证据和下一轮动作。
- 所有维度 delta 与 overall delta 都由服务端计算，不采信模型生成的算术结果，也不会把历史 Qwen 分数与 GPT-5.6 Terra 分数直接相减。
- 非同一场景或不可比图片仍会保留结果和 caveat，但不会展示进步徽章，也不会进入复拍进度曲线。
- `RetakeComparisonPanel` 展示本次配对证据和动作，`RetakeProgressPanel` 只聚合同一来源链中的可比结果。

### 模型路由与持久化

- 普通工作台新增 Qwen 3.5 / GPT-5.5 模型选择器；Qwen 保持兼容默认值，GPT-5.5 通过 OpenAI Responses API 与严格 Structured Outputs 处理真实照片。
- 复拍请求在前后端都归一化为 `retake_compare` + GPT-5.6 Terra，并通过模型相关的复用边界避免误返回旧模型点评。
- 配对结果复用现有 `Review.source_review_id` 与 `Review.result_json.comparison`，无需新增数据表或迁移。
- GPT-5.6 Terra 返回的 `visual_reference_prompt` 进入既有 `review_linked` / `retake_reference` 生图流程；生成图只作为下一轮视觉目标，不参与进步评分。

### 产品入口与 Build Week 证据

- 桌面和移动导航、首页、点评历史、点评详情与标准工作台都提供 Retake Coach 的可见入口，不依赖隐藏 query parameter。
- `README.md` 记录 Build Week 前后边界、GPT-5.5 / GPT-5.6 Terra 调用路径、环境变量和验证证据。
- Build Week 基线证据、贡献日志、授权样例清单、演示脚本、评委测试说明、提交文案和脱敏在线调用结果已统一迁移到仓库外的 PicSpeak 项目文档库 `11 - OpenAI Build Week 2026/`。
- `backend/.env.example` 新增普通 OpenAI 点评与复拍分析的独立 endpoint、模型、reasoning effort 和 timeout 配置。

### 首页更新记录同步

- `/updates` 中、英、日三语数据新增本条记录，`docPath` 统一指向 `docs/changelog/CHANGELOG.md#2026-07-17-gpt56-retake-coach`。
- 首页联系区的三语“更新记录”提示改为 GPT-5.6 Terra Retake Coach 主题。
- `README.md`、`README.zh-CN.md` 的最新 changelog 链接同步到本条锚点。
- `CLAUDE.md` 补充模型路由、复拍比较流程、关键文件与配置约束。

### 影响文件

#### 后端

- `backend/.env.example`
- `backend/app/api/routers/review_create.py`
- `backend/app/api/routers/review_support.py`
- `backend/app/core/config.py`
- `backend/app/schemas.py`
- `backend/app/services/ai.py`
- `backend/app/services/retake_comparison.py`
- `backend/app/services/review_task_processor.py`
- `backend/tests/test_guest_quota_scope.py`
- `backend/tests/test_openai_photo_review.py`
- `backend/tests/test_retake_comparison.py`
- `backend/tests/test_retake_review_contract.py`

#### 前端

- `frontend/src/app/retake/`
- `frontend/src/app/workspace/page.tsx`
- `frontend/src/app/account/reviews/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/components/home/HomePageClient.tsx`
- `frontend/src/components/layout/{Header,HeaderControls,MarketingHeader}.tsx`
- `frontend/src/features/reviews/components/{RetakeComparisonPanel,RetakeProgressPanel}.tsx`
- `frontend/src/features/workspace/components/{ReplayBanner,RetakeWorkspaceIntro,ReviewModelPicker}.tsx`
- `frontend/src/features/workspace/hooks/useReplayContext.ts`
- `frontend/src/lib/{content-conversion,retake-coach-copy,retake-coach,retake-progress,types}.ts`
- `frontend/test/{content-conversion,retake-coach,retake-progress}.test.ts`

#### 文档与证据

- `.gitignore`
- `README.md`
- `README.zh-CN.md`
- `CLAUDE.md`
- 仓库外 PicSpeak 项目文档库：`11 - OpenAI Build Week 2026/`
- `docs/changelog/CHANGELOG.md`
- `docs/changelog/CHANGELOG_WORKFLOW.md`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/content-bundles.test.ts`

### 验证

- 原功能提交 `2a626aabab30d5cdb45ca0450fdd1ce7a5387b4c` 记录：208 个 backend tests 与 11 个 subtests、97 个 frontend tests、typecheck、lint、121 页面 production build，以及 GPT-5.5 / GPT-5.6 Terra 在线图片调用均已通过。
- 三语 updates JSON 通过 `JSON.parse`。
- `cd frontend && npm test -- content-bundles.test.ts` -> 98 passed；新增回归断言会检查三语 ID 对齐、实际 changelog 锚点存在、最新条目 ID 与锚点一致及日期倒序。
- `cd frontend && npm run typecheck` 通过。
- `cd frontend && npm run lint` 通过。
- `cd frontend && npm run build` 通过，生成 121 个静态页面。
- `git diff --check`、changelog / workflow 外部镜像 SHA256 对比与旧拆分路径扫描通过。

---

<a id="2026-07-01-header-usage-nav-visibility"></a>

## 2026-07-01 - header usage nav visibility

日期：2026-07-01

### 概览

这次更新修复了应用内顶栏和首页顶栏不一致的问题：工作台等应用内页面现在会固定显示“额度”入口，手机端导航也同样保留额度按钮，避免用户在未登录、Guest 或水合前状态下找不到用量页面。

- 应用内 `Header` 的“额度”导航从账号登录态中拆出，变成始终可见的公共入口。
- 手机端 tab 导航也不再依赖登录态，工作台、AI 创作、影像长廊、额度和镜头手记都会稳定出现。
- 账号计划、更多菜单里的登录态分支和 Clerk 控件仍然等 hydration 后的真实非 Guest 用户状态，避免首屏闪出错误账号壳。
- 桌面中等宽度下收紧顶栏导航间距，并让 PicSpeak 品牌文字到 `lg` 宽度再显示，优先保留功能入口。
- 回归测试更新为明确锁定“公共导航常驻、账号控件按登录态显示”的规则。

### 顶栏和移动端导航

- `header-auth-visibility.ts` 现在把 `showUsageNav` 和 `showMobileTabs` 视为公共导航开关，始终返回 `true`。
- `Header.tsx` 因此会在工作台等应用内页面固定渲染 `/account/usage` 的“额度”链接。
- 移动端应用内二级导航会稳定显示包含“额度”的 tab 列表，不再因为 Guest token、未登录或 hydration 前状态消失。

### 响应式收紧和回归测试

- `Header.tsx` 与 `MarketingHeader.tsx` 在 `md` 宽度使用更紧的 gap 和 `13px` 字号，`lg` 以上恢复原有间距与字号。
- 顶栏品牌文字从 `sm` 改为 `lg` 才显示，为中等宽度桌面导航留出空间。
- `header-auth-visibility.test.ts` 更新断言：未水合、无用户信息和 Guest token 场景下，额度入口与移动端 tab 仍可见；只有账号控件保持隐藏。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次顶栏额度入口和移动端导航固定记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-07-01-header-usage-nav-visibility`。
- 首页底部“更新记录”三语 hint 改为本次顶栏额度入口主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。
- `CLAUDE.md` 补充 Header 可见性边界，提醒后续开发不要把公共导航重新绑回账号态。

### 影响文件

#### 前端

- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/MarketingHeader.tsx`
- `frontend/src/components/layout/header-auth-visibility.ts`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/header-auth-visibility.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`
- `CLAUDE.md`

### 验证

- `cd frontend && npm test -- header-auth-visibility.test.ts` -> `83 passed`。
- `cd frontend && npm run typecheck`。
- `cd frontend && npm run lint`。
- `cd frontend && npm run build` -> 生成 120 个静态页面。
- Playwright + 系统 Chrome 页面检查已尝试，但本地 dev 环境因 Clerk session token 刷新重定向循环未能渲染 `/workspace`，未作为通过项记录。
- `node -e "for (const f of ['zh','en','ja']) JSON.parse(require('fs').readFileSync('frontend/src/content/updates/'+f+'.json', 'utf8'));"` -> JSON 解析通过。
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致。
- `git diff --check`。

---

<a id="2026-06-21-frontend-extraction-jsonld-hardening"></a>

## 2026-06-21 - frontend extraction jsonld hardening

日期：2026-06-21

### 概览

这次更新把多个前端页面中重复的 UI、日期格式化、checkout 和结构化数据逻辑抽成可复用 helper/component，让生成页、账户页、点评历史、Gallery 和首页更容易维护，同时补强 JSON-LD script 输出的转义保护。

- `/generate` 继续保留原有模板选择、prompt example、负面 prompt、额度估算、AI 生图与历史入口，但页面主体拆为表单、头部、定价等独立组件。
- 账户用量页、点评历史页、收藏页、Gallery 和关联复拍参考图组件复用统一的日期、图片类型文案和 credit pack checkout 流程。
- 首页联系区、生图定价区和首页结构化数据 builder 从 `HomePageClient` 中拆出，公开页面 JSON-LD 统一使用安全序列化。
- `singlePageAlternates()` 只保留 canonical 与 `x-default`，避免单 URL 公共页面继续声明不准确的多语言 hreflang。
- 新增/调整测试覆盖 JSON-LD 序列化与 hreflang 输出。

### 生成页与账户页面拆分

- `GeneratePageClient` 复用 `GeneratePageHeader`、`GenerateFormPanel` 和 `GenerationPricingGrid`，把模板卡片、prompt 表单、质量/尺寸/风格选择、prompt example 与定价说明从页面文件中移出。
- `generation-page-copy.ts` 统一维护生成页模板/质量/尺寸文案 key、CTA 判断、历史时间格式化和字符串插值。
- 账户用量页改用 `BillingContactModal`、`UsageGenerationCreditsPanel` 和 `UsageQuotaPanel`，并把激活码和订阅到期文案提取到 `usage-page-copy.ts`。
- `useCreditPackCheckout()` 统一处理 credit pack checkout 弹窗、返回路径、错误文案和 `credit_pack_checkout_started` 事件，供 `/generate`、`/account/usage` 和点评关联生图入口复用。

### Gallery、点评历史与日期工具

- `date-filters.ts` 统一 `yyyy/mm/dd` 输入归一化、ISO 转换和真实日期校验，Gallery 与点评历史筛选共用同一套逻辑。
- `gallery-query.ts` 集中维护 Gallery filter URL 参数、API query 和分页大小。
- `ReviewHistoryPanels` 与 `review-history-copy.ts` 承接点评历史卡片、趋势面板、骨架屏、图片类型标签和三语文案，缩短 account reviews 页面。
- 收藏页、Gallery 和激活码弹窗改用 `localeToIntlLocale()`，减少重复的 `zh-CN` / `en-US` / `ja-JP` 映射。

### JSON-LD 与首页结构化数据

- 新增 `serializeJsonLd()`，对 `<`、U+2028 和 U+2029 做转义，降低 JSON-LD 内容打断 `<script>` 标签的风险。
- 首页、locale layout、Blog index、Blog post 和作者页的 JSON-LD script 改用 `serializeJsonLd()`。
- `home-structured-data.ts` 新增 SoftwareApplication、Person、SoftwareSourceCode 和 FAQPage builder，首页组件只负责组装和渲染。
- 首页联系区和 GPT Image 2 定价区拆为 `HomeContactSection`、`HomeGenerationPricingSection`，X 图标抽为共享 `XBrandIcon`。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次前端拆分、共享 checkout/date helper、JSON-LD 序列化和 hreflang 调整记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-06-21-frontend-extraction-jsonld-hardening`。
- 首页底部“更新记录”三语 hint 改为前端拆分与 JSON-LD hardening 主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。
- `CLAUDE.md` 补充 JSON-LD 序列化与共享日期/checkout helper 的维护约定。

### 影响文件

#### 前端

- `frontend/.eslintrc.json`
- `frontend/src/app/[locale]/blog/BlogIndexPageContent.tsx`
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx`
- `frontend/src/app/[locale]/layout.tsx`
- `frontend/src/app/account/favorites/page.tsx`
- `frontend/src/app/account/generations/page.tsx`
- `frontend/src/app/account/layout.tsx`
- `frontend/src/app/account/reviews/layout.tsx`
- `frontend/src/app/account/reviews/page.tsx`
- `frontend/src/app/account/usage/layout.tsx`
- `frontend/src/app/account/usage/page.tsx`
- `frontend/src/app/author/asa-zhou/page.tsx`
- `frontend/src/app/gallery/GalleryClientPage.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/generate/GeneratePageClient.tsx`
- `frontend/src/app/generate/layout.tsx`
- `frontend/src/app/generate/prompts/[id]/page.tsx`
- `frontend/src/app/generate/prompts/page.tsx`
- `frontend/src/app/generation-tasks/[taskId]/page.tsx`
- `frontend/src/app/reviews/[reviewId]/layout.tsx`
- `frontend/src/components/account/{BillingContactModal,UsageGenerationCreditsPanel,UsageQuotaPanel}.tsx`
- `frontend/src/components/billing/ActivationCodeModal.tsx`
- `frontend/src/components/gallery/GalleryFilters.tsx`
- `frontend/src/components/home/{HomeContactSection,HomeGenerationPricingSection,HomePageClient}.tsx`
- `frontend/src/components/layout/RouteSuspenseBoundary.tsx`
- `frontend/src/components/ui/XBrandIcon.tsx`
- `frontend/src/features/generations/components/{GenerateFormPanel,GeneratePageHeader,GenerationPricingGrid}.tsx`
- `frontend/src/features/generations/generation-page-copy.ts`
- `frontend/src/features/reviews/components/{ReviewHistoryPanels,ReviewReferenceGenerationPanel}.tsx`
- `frontend/src/lib/{date-filters,gallery-query,home-structured-data,json-ld,locale,review-history-copy,seo,usage-page-copy}.ts`
- `frontend/src/lib/hooks/useCreditPackCheckout.ts`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/home-structured-data.test.ts`
- `frontend/test/seo-alternates.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`
- `CLAUDE.md`

### 验证

- `node -e "for (const f of ['zh','en','ja']) JSON.parse(require('fs').readFileSync('frontend/src/content/updates/'+f+'.json', 'utf8'));"` -> JSON 解析通过。
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致。
- `cd frontend && npm run typecheck`。
- `cd frontend && npm run lint`。
- `cd frontend && npm run test` -> `83 passed`。
- `cd frontend && npm run build` -> 生成 120 个静态页面。
- `git diff --check` -> 无 whitespace error（仅 CRLF 换行提醒）。

---

<a id="2026-06-10-seo-sitemaps-generate-fallback"></a>

## 2026-06-10 - seo sitemaps generate fallback

日期：2026-06-10

### 概览

这次更新继续补强 PicSpeak 的公开发现与 AI-search/GEO 可读性：`/generate` 从全客户端页面拆为 server page + client component，并保留服务端可见的 SEO fallback；robots、主 sitemap、图片 sitemap 与新增 news sitemap 对齐；Gallery、Affiliate 和 Prompt Example 的 metadata / JSON-LD 也抽成可测试 helper，降低后续 SEO 入口漂移。

- `/generate` 现在由 server page 输出 `GenerateSeoFallback`，同时把原交互流程迁移到 `GeneratePageClient`。
- 新增 `/sitemap-news.xml`，用最新 Updates 条目生成 Google News sitemap metadata，并在 `robots.ts` 中声明。
- `robots.ts` 对公开 crawler 增加私有路径 disallow 与 crawl delay，同时继续允许搜索和 AI crawler 访问公开内容。
- 首页 canonical / hreflang 的 `x-default` 改为 `/en`，并让 `llms.txt` 同步显示英文首页为 x-default。
- Affiliate、Gallery 和 Prompt Example 的 metadata / JSON-LD 抽成 helper，并用测试保护结构化数据字段。

### 生成页 SEO fallback

- `frontend/src/app/generate/page.tsx` 不再是 client component，而是组合 `GenerateSeoFallback` 和 `GeneratePageClient`。
- `frontend/src/app/generate/GeneratePageClient.tsx` 承接原生成页模板选择、prompt example 应用、额度估算、登录/升级门槛、信用包 checkout 和生成任务跳转。
- `frontend/src/components/generation/GenerateSeoFallback.tsx` 用 `GENERATION_TEMPLATES`、quality 和 size 配置输出 screen-reader-only 的 crawlable 内容，确保生成页核心模板说明不依赖 hydration。

### Sitemap、robots 与结构化数据

- `frontend/src/lib/news-sitemap.ts` 和 `frontend/src/app/sitemap-news.xml/route.ts` 新增 news sitemap 生成与静态 XML route。
- `frontend/src/app/robots.ts` 同时声明普通 sitemap、image sitemap 和 news sitemap，并对 `/api/`、账户、工作台、任务、生成结果等私有路径设置 disallow。
- `frontend/src/lib/seo.ts` 新增 `buildAffiliateMetadata()`，Affiliate 页复用统一 metadata helper 并补上 robots 与 social preview。
- `frontend/src/lib/gallery-schema.ts` 新增 `buildGalleryCollectionJsonLd()`，Gallery schema 增加 `hasPart`，把公开点评、demo review 和 prompt practice 作为可引用部分。
- `frontend/src/content/generation/prompt-examples.ts` 新增 `buildPromptExampleCreativeWorkJsonLd()`，Prompt Example 结构化数据补充 learningResourceType、educationalLevel 与 teaches。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次生成页 SEO fallback、news sitemap、robots 和结构化数据更新记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-06-10-seo-sitemaps-generate-fallback`。
- 首页底部“更新记录”三语 hint 改为生成页 SEO fallback、sitemap 与结构化数据主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。
- `CLAUDE.md` 补充 `/generate` SEO fallback、robots 和 sitemap routes 是公开 AI-search/GEO surface 的一部分。

### 影响文件

#### 前端

- `frontend/next.config.mjs`
- `frontend/public/llms.txt`
- `frontend/src/app/affiliate/page.tsx`
- `frontend/src/app/gallery/layout.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/generate/page.tsx`
- `frontend/src/app/generate/GeneratePageClient.tsx`
- `frontend/src/app/generate/prompts/[id]/page.tsx`
- `frontend/src/app/layout.tsx`
- `frontend/src/app/robots.ts`
- `frontend/src/app/sitemap.ts`
- `frontend/src/app/sitemap-news.xml/route.ts`
- `frontend/src/components/generation/GenerateSeoFallback.tsx`
- `frontend/src/content/generation/prompt-examples.ts`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/gallery-schema.ts`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/src/lib/llms.ts`
- `frontend/src/lib/news-sitemap.ts`
- `frontend/src/lib/seo.ts`
- `frontend/test/blog-content.test.ts`
- `frontend/test/generation-prompt-examples.test.ts`
- `frontend/test/security-headers.test.ts`
- `frontend/test/seo-alternates.test.ts`
- `frontend/test/seo-assets.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`
- `CLAUDE.md`

### 验证

- `node -e "for (const f of ['zh','en','ja']) JSON.parse(require('fs').readFileSync('frontend/src/content/updates/'+f+'.json', 'utf8'));"` -> JSON 解析通过。
- `cd frontend && node --test test/blog-content.test.ts test/generation-prompt-examples.test.ts test/security-headers.test.ts test/seo-alternates.test.ts test/seo-assets.test.ts` -> `29 passed`。
- `cd frontend && npm run test` -> `82 passed`。
- `cd frontend && npm run typecheck`。
- `cd frontend && npm run lint`。
- `cd frontend && npm run build` -> 生成 120 个静态页面。
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致。
- `git diff --check`。

---

<a id="2026-06-08-ai-markdown-website-jsonld"></a>

## 2026-06-08 - ai markdown website jsonld

日期：2026-06-08

### 概览

这次更新把 PicSpeak 的 AI 可读公开内容入口继续补齐：新增 `/ai-content/*.md` Markdown mirror 路由，让首页、Lens Notes、Prompt Library、Gallery 和 Updates 都有轻量可引用摘要；`llms.txt` 改为从同一份页面配置生成镜像链接；首页 WebSite JSON-LD 也扩展出搜索与 Updates 订阅动作，并给 BlogPosting 增加可测试的 `wordCount`。

- 新增 `/ai-content/home.md`、`/ai-content/lens-notes.md`、`/ai-content/prompt-library.md`、`/ai-content/gallery.md`、`/ai-content/updates.md` 五个 Markdown mirror。
- `frontend/src/lib/ai-markdown.ts` 统一维护 mirror 页面配置、源页面 URL 和 Markdown 输出。
- `llms.txt` 增加 Markdown content mirrors 段落，并由 `getLlmsText()` 与静态 `frontend/public/llms.txt` 保持一致。
- `WebSite` JSON-LD 新增 `SearchAction` 和 `SubscribeAction`，把 Gallery 搜索和 Updates 入口纳入结构化数据。
- BlogPosting JSON-LD 新增 `wordCount`，并用内容级测试保护估算逻辑。

### AI Markdown mirrors

- `frontend/src/app/ai-content/[slug]/route.ts` 新增公开 Markdown route，未知 slug 返回 `404` 和 `no-store`。
- `generateStaticParams()` 只输出配置内的 `.md` slug，路由响应使用 `text/markdown; charset=utf-8` 和一小时公开缓存。
- `AI_MARKDOWN_CONTENT_PAGES` 覆盖产品概览、Lens Notes、Prompt Library、Gallery 和 Updates，给 AI crawler 提供更稳定的摘要入口。

### llms.txt 与结构化数据

- `frontend/src/lib/llms.ts` 从 `AI_MARKDOWN_CONTENT_PAGES` 生成 Markdown mirror 链接，避免静态 `llms.txt` 与源码配置漂移。
- `frontend/public/llms.txt` 同步新增 Markdown content mirrors 段落，列出每个 Markdown mirror 与对应 source 页面。
- `frontend/src/lib/seo.ts` 新增 `buildWebSiteJsonLd()`，并让 locale layout 复用该 helper 输出 WebSite schema。
- BlogPosting JSON-LD 的 `wordCount` 由 `estimateBlogPostWordCount()` 从标题、intro、takeaway 和正文段落估算。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次 AI Markdown mirrors、`llms.txt` 和 WebSite JSON-LD 更新记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-06-08-ai-markdown-website-jsonld`。
- 首页底部“更新记录”三语 hint 改为 AI Markdown mirrors、`llms.txt` 和 WebSite JSON-LD 主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。
- `CLAUDE.md` 补充 `/ai-content/*.md` Markdown mirrors 是公开 AI-search/GEO surface 的一部分。

### 影响文件

#### 前端

- `frontend/src/app/ai-content/[slug]/route.ts`
- `frontend/src/app/[locale]/layout.tsx`
- `frontend/src/lib/ai-markdown.ts`
- `frontend/src/lib/llms.ts`
- `frontend/src/lib/seo.ts`
- `frontend/public/llms.txt`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/blog-content.test.ts`
- `frontend/test/seo-alternates.test.ts`
- `frontend/test/seo-assets.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`
- `CLAUDE.md`

### 验证

- `node -e "for (const f of ['zh','en','ja']) JSON.parse(require('fs').readFileSync('frontend/src/content/updates/'+f+'.json', 'utf8'));"` -> JSON 解析通过
- `cd frontend && node --test test/blog-content.test.ts test/seo-alternates.test.ts test/seo-assets.test.ts` -> `17 passed`
- `cd frontend && npm run test` -> `76 passed`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build` -> 生成 119 个静态页面
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致
- `git diff --check`

---

<a id="2026-06-07-web-vitals-canonical-speakable"></a>

## 2026-06-07 - web vitals canonical speakable

日期：2026-06-07

### 概览

这次更新把公开页的运行质量、规范域名和文章可读结构继续补齐：前端开始用 Next Web Vitals hook 上报 Core Web Vitals 及相关浏览器性能指标，后端产品分析事件 catalog 也纳入 `web_vital_reported`；生产域名增加 `www.picspeak.art` 到 `picspeak.art`、HTTP 到 HTTPS 的 canonical redirect；BlogPosting JSON-LD 抽成可测试 helper，并把文章标题和 intro 标记为 speakable 内容。

- 前端 `PerformanceTelemetry` 接入 `useReportWebVitals`，把 LCP / INP / CLS 等指标发送到产品分析事件。
- 后端 `STAGE_A_EVENT_CATALOG` 新增 `web_vital_reported`，让性能指标进入运营分析事件目录。
- `next.config.mjs` 新增 canonical redirects，强制生产入口使用 `https://picspeak.art`。
- Blog 文章 JSON-LD 通过 `buildBlogPostingJsonLd` 统一生成，并新增 `SpeakableSpecification`。
- 新增 Web Vitals、canonical redirect 和 Blog speakable 的回归测试。

### Web Vitals 与产品分析

- `frontend/src/lib/web-vitals.ts` 新增 Core Web Vitals 判定、analytics payload 构造和上报 helper。
- `frontend/src/components/performance/PerformanceTelemetry.tsx` 在保持 Vercel Analytics / Speed Insights 延迟加载的同时，通过 `useReportWebVitals` 上报浏览器性能指标。
- `frontend/src/lib/product-analytics.ts` 把 `web_vital_reported` 加入前端产品分析事件类型。
- `backend/app/services/product_analytics.py` 和 `backend/tests/test_product_analytics_service.py` 同步补齐后端事件 catalog 和测试。

### Canonical redirects 与安全回归

- `frontend/next.config.mjs` 新增 redirects：`www.picspeak.art/*` 永久跳转到 `https://picspeak.art/*`。
- 当生产 host 是 `picspeak.art` 且 `x-forwarded-proto=http` 时，也会永久跳转到 HTTPS。
- `frontend/test/security-headers.test.ts` 覆盖 canonical redirect 配置，避免后续调整 security headers 时丢失规范域名收口。

### Blog speakable 结构化数据

- `frontend/src/lib/seo.ts` 新增 `buildBlogPostingJsonLd`，把 BlogPosting JSON-LD 从组件内联对象抽成可测试 helper。
- BlogPosting JSON-LD 新增 `articleBody: post.intro` 与 `SpeakableSpecification`，指向文章 H1 和 `data-speakable="blog-intro"`。
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx` 为文章 intro 增加 `data-speakable="blog-intro"` 标记，并继续输出 article / breadcrumb / author 结构化数据。
- `frontend/test/blog-content.test.ts` 补充 Blog speakable JSON-LD 回归保护。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次 Web Vitals、canonical redirects 和 Blog speakable 更新记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-06-07-web-vitals-canonical-speakable`。
- 首页底部“更新记录”三语 hint 改为 Web Vitals、canonical 和 speakable 主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。

### 影响文件

#### 后端

- `backend/app/services/product_analytics.py`
- `backend/tests/test_product_analytics_service.py`

#### 前端

- `frontend/next.config.mjs`
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx`
- `frontend/src/components/performance/PerformanceTelemetry.tsx`
- `frontend/src/lib/product-analytics.ts`
- `frontend/src/lib/seo.ts`
- `frontend/src/lib/web-vitals.ts`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/blog-content.test.ts`
- `frontend/test/security-headers.test.ts`
- `frontend/test/web-vitals.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`

### 验证

- `node -e "const fs=require('fs'); for (const f of ['zh','en','ja']) JSON.parse(fs.readFileSync('frontend/src/content/updates/'+f+'.json','utf8'));"`
- `cd frontend && node --test test/blog-content.test.ts test/security-headers.test.ts test/web-vitals.test.ts` -> `9 passed`
- `cd frontend && npm run test` -> `74 passed`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build` -> 生成 114 个静态页面
- `cd backend && ..\.venv\Scripts\python.exe -m unittest discover -s tests -p "test_product_analytics_service.py"` -> `5 passed`
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致
- `git diff --check`

---

<a id="2026-06-06-indexnow-image-sitemap-author"></a>

## 2026-06-06 - indexnow image sitemap author

日期：2026-06-06

### 概览

这次更新把 PicSpeak 的公开内容发现链路继续补齐：新增图片 sitemap 和 robots 暴露入口，让 Prompt Library 示例图、公开长廊和公开 demo review 图片可以被搜索引擎更明确地发现；新增 Asa Zhou author 实体页，并把作者 `@id` 从首页片段改为稳定的 Person URL；同时增加 IndexNow 提交脚本和 GitHub Actions 部署成功钩子，帮助 sitemap、作者页和关键公开入口在部署后更快通知搜索引擎。

- 新增 `/sitemap-images.xml`，覆盖 Prompt Library 示例图、Gallery OG 图和公开 demo review 图片。
- `robots.txt` 同时声明普通 sitemap 和图片 sitemap，`sitemap.ts` 增加 `/author/asa-zhou`。
- 新增 `/author/asa-zhou` 可索引作者页，输出 Person / ProfilePage JSON-LD，并接入 marketing shell 与公开缓存。
- Blog 索引页从全客户端组件改为 server-rendered 内容组件，仅保留浏览量为小型 client island。
- 新增 IndexNow URL 规范化、payload 构造、提交 helper、CLI 脚本和 deployment_success GitHub Actions workflow。

### 公开发现与图片索引

- `frontend/src/lib/image-sitemap.ts` 生成 image sitemap 条目和 XML，覆盖 `/gallery`、公开 demo review 与所有 generation prompt example 详情页。
- `frontend/src/app/sitemap-images.xml/route.ts` 以 `application/xml` 暴露图片 sitemap，并设置公开缓存。
- `frontend/src/app/robots.ts` 将 `sitemap` 改为同时包含 `/sitemap.xml` 与 `/sitemap-images.xml`。
- `frontend/src/app/sitemap.ts` 增加 `/author/asa-zhou` 公开条目，`frontend/src/lib/route-shell.ts` 与 `next.config.mjs` 也把 `/author` 纳入营销页和缓存范围。

### Author 实体与 Blog 索引 SSR

- `frontend/src/app/author/asa-zhou/page.tsx` 新增作者实体页，包含 profile metadata、社交链接、主题领域和 Person / ProfilePage JSON-LD。
- `frontend/src/lib/site.ts` 将 `siteConfig.author.id` 更新为 `https://picspeak.art/author/asa-zhou#person`，让 Blog 与作者页引用同一个稳定实体。
- `frontend/src/app/[locale]/blog/BlogIndexPageContent.tsx` 承担 Blog 索引静态内容、CollectionPage JSON-LD 和作者 JSON-LD 的 server render。
- `frontend/src/app/[locale]/blog/BlogViewCount.tsx` 只保留浏览量获取和展示为 client island，减少 Blog 索引首屏对客户端 hydration 的依赖。

### IndexNow 自动化

- `frontend/src/lib/indexnow.ts` 新增 URL 去重、站内 URL 过滤、payload 构造和 `submitIndexNowUrls` helper。
- `frontend/scripts/submit-indexnow.mjs` 可在部署后提交关键公开 URL、普通 sitemap 和图片 sitemap。
- `frontend/package.json` 新增 `npm run indexnow:submit`。
- `.github/workflows/indexnow.yml` 在 `deployment_status` 为 main 成功或手动触发时运行，使用 `INDEXNOW_KEY` secret 提交更新。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次 IndexNow、图片 sitemap、author 实体页与 Blog 索引 SSR 更新记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-06-06-indexnow-image-sitemap-author`。
- 首页底部“更新记录”三语 hint 改为 IndexNow、图片 sitemap 和作者实体页主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。

### 影响文件

#### 前端

- `.github/workflows/indexnow.yml`
- `frontend/next.config.mjs`
- `frontend/package.json`
- `frontend/scripts/submit-indexnow.mjs`
- `frontend/src/app/[locale]/blog/BlogIndexPageContent.tsx`
- `frontend/src/app/[locale]/blog/BlogViewCount.tsx`
- `frontend/src/app/[locale]/blog/page.tsx`
- `frontend/src/app/blog/page.tsx`
- `frontend/src/app/author/asa-zhou/page.tsx`
- `frontend/src/app/robots.ts`
- `frontend/src/app/sitemap.ts`
- `frontend/src/app/sitemap-images.xml/route.ts`
- `frontend/src/lib/image-sitemap.ts`
- `frontend/src/lib/indexnow.ts`
- `frontend/src/lib/route-shell.ts`
- `frontend/src/lib/site.ts`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/blog-content.test.ts`
- `frontend/test/indexnow.test.ts`
- `frontend/test/seo-assets.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`

### 验证

- `node -e "const fs=require('fs'); for (const f of ['zh','en','ja']) JSON.parse(fs.readFileSync('frontend/src/content/updates/'+f+'.json','utf8'));"`
- `cd frontend && node --test test/blog-content.test.ts test/indexnow.test.ts test/seo-assets.test.ts` -> `13 passed`
- `cd frontend && npm run indexnow:submit` -> 本地未配置 `INDEXNOW_KEY`，按预期跳过提交
- `cd frontend && npm run test` -> `70 passed`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build` -> 生成 114 个静态页面
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致
- `git diff --check`

---

<a id="2026-06-05-structured-data-seo-alternates"></a>

## 2026-06-05 - structured data seo alternates

日期：2026-06-05

### 概览

这次更新补强了公开内容页给搜索引擎、AI crawler 和社交预览读取的结构化信号。Blog 文章会额外输出面包屑 JSON-LD，公开示例点评页会输出 Review / CreativeWork / Rating 结构化数据；默认 `/updates` 页面也从 layout 静态 metadata 改为页面级 `generateMetadata`，让 canonical、hreflang、Open Graph 和 Twitter metadata 更集中、更容易回归测试。

- Blog 文章详情页新增 `BreadcrumbList` JSON-LD，串起 locale 首页、Blog 索引和当前文章。
- 公开示例点评页新增 Review JSON-LD，包含示例图、讲评正文、评分、被评作品和发布者信息。
- `/updates` 默认页 metadata 改为页面级生成，三语 updates 页共用同一份 hreflang alternates 常量。
- SEO helper 集中维护 Blog breadcrumb、updates metadata 和 updates alternates，避免多个入口重复手写。
- 新增 Node 测试覆盖面包屑、Review JSON-LD、updates metadata 归属与 alternates。

### 结构化数据补强

- `frontend/src/lib/seo.ts` 新增 `buildBlogBreadcrumbJsonLd`，用于生成 Blog 文章面包屑结构化数据。
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx` 在现有 author / article JSON-LD 之外输出 `picspeak-blog-breadcrumb-structured-data`。
- `frontend/src/lib/demo-review.ts` 新增 `buildDemoReviewJsonLd` 和示例评分常量，统一构造公开示例点评的 Review JSON-LD。
- `frontend/src/app/reviews/[reviewId]/layout.tsx` 只在公开 demo review ID 上注入 `picspeak-demo-review-structured-data`，非 demo review 仍沿用 noindex metadata。

### Updates metadata 与 hreflang

- `frontend/src/lib/seo.ts` 新增 `UPDATES_LANGUAGE_ALTERNATES` 与 `buildDefaultUpdatesMetadata`，统一默认 `/updates` 和 locale updates 页的语言互链。
- `frontend/src/app/updates/page.tsx` 通过 `generateMetadata()` 输出默认 updates 页 metadata、Open Graph 与 Twitter 预览。
- `frontend/src/app/updates/layout.tsx` 移除静态 metadata，避免 layout 层继续承载页面专属 SEO 数据。
- `frontend/src/app/[locale]/updates/page.tsx` 复用 `UPDATES_LANGUAGE_ALTERNATES`，减少三语页和默认页之间的 hreflang 漂移。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次结构化数据与 updates metadata 更新记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-06-05-structured-data-seo-alternates`。
- 首页底部“更新记录”三语 hint 改为结构化数据、示例点评与 updates metadata 主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。

### 影响文件

#### 前端

- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx`
- `frontend/src/app/[locale]/updates/page.tsx`
- `frontend/src/app/reviews/[reviewId]/layout.tsx`
- `frontend/src/app/updates/layout.tsx`
- `frontend/src/app/updates/page.tsx`
- `frontend/src/lib/demo-review.ts`
- `frontend/src/lib/seo.ts`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/demo-review.test.ts`
- `frontend/test/seo-alternates.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`

### 验证

- `node -e "const fs=require('fs'); for (const f of ['zh','en','ja']) JSON.parse(fs.readFileSync('frontend/src/content/updates/'+f+'.json','utf8'));"`
- `cd frontend && node --test test/demo-review.test.ts test/seo-alternates.test.ts` -> `11 passed`
- `cd frontend && npm run test` -> `62 passed`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build` -> 生成 112 个静态页面
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致
- `git diff --check`

---

<a id="2026-06-04-blog-og-image-cache"></a>

## 2026-06-04 - blog og image cache

日期：2026-06-04

### 概览

这次更新让博客文章分享图从全站默认 OG 图改为每篇文章按标题和分类动态生成，并给公开页面补上 CDN 缓存策略。分享到社交平台时，博客链接会带出更贴合文章主题的 1200x630 图片；公开页也可以通过 `s-maxage` 和 `stale-while-revalidate` 减少重复渲染压力。

- 新增英文默认博客与三语博客的 `opengraph-image` 路由，按文章标题和分类生成专属 PNG。
- 内置 Cormorant Garamond 与 DM Sans WOFF 字体，并把字体文件纳入 Next 输出追踪，避免部署后 OG 路由缺字体。
- 博客结构化数据和 Twitter card 改为指向文章专属 OG 图片。
- 公开首页、博客、更新记录、Prompt Library、法律页和 Affiliate 页面增加 CDN 缓存响应头。
- sitemap 移除不应公开索引的 `/workspace` 条目。

### 博客分享图与字体

- `frontend/src/app/blog/[slug]/opengraph-image.tsx` 为英文默认博客文章生成 OG 图，找不到文章时回退到 Lens Notes 通用标题。
- `frontend/src/app/[locale]/blog/[slug]/opengraph-image.tsx` 为 `zh` / `en` / `ja` locale 博客文章生成同款 OG 图，并处理非法 locale 或缺失 slug 的 fallback。
- `frontend/src/lib/blog-og-image.tsx` 负责 1200x630 OG 图布局、标题截断、分类标签和品牌页脚。
- `frontend/src/lib/blog-og-fonts.ts` 从 `public/fonts` 读取并缓存 WOFF 字体，`next.config.mjs` 用 `outputFileTracingIncludes` 保证部署产物包含字体。

### 公开页面缓存与索引边界

- `frontend/next.config.mjs` 新增公开页面 `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`。
- 缓存范围覆盖首页、三语首页、博客、三语博客、更新记录、Prompt Library、隐私、条款和 Affiliate 页面。
- `frontend/src/app/sitemap.ts` 移除 `/workspace`，避免把工作台作为公开 sitemap URL。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次博客 OG 图与公开页缓存更新记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-06-04-blog-og-image-cache`。
- 首页底部“更新记录”三语 hint 改为博客专属分享图、公开页缓存和 sitemap 收口主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。

### 影响文件

#### 前端

- `frontend/next.config.mjs`
- `frontend/src/app/blog/[slug]/page.tsx`
- `frontend/src/app/blog/[slug]/opengraph-image.tsx`
- `frontend/src/app/[locale]/blog/[slug]/page.tsx`
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx`
- `frontend/src/app/[locale]/blog/[slug]/opengraph-image.tsx`
- `frontend/src/app/sitemap.ts`
- `frontend/src/lib/blog-og-fonts.ts`
- `frontend/src/lib/blog-og-image.tsx`
- `frontend/src/lib/blog-og-types.ts`
- `frontend/public/fonts/{CormorantGaramond-SemiBold,DMSans-Medium}.woff`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `frontend/test/blog-og-image.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`

### 验证

- `node -e "const fs=require('fs'); for (const f of ['zh','en','ja']) JSON.parse(fs.readFileSync('frontend/src/content/updates/'+f+'.json','utf8'));"`
- `cd frontend && node --test test/blog-og-image.test.ts` -> `6 passed`
- `cd frontend && npm run test` -> `56 passed`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build` -> 生成 112 个静态页面
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致
- `git diff --check`

---

<a id="2026-06-02-home-h1-ssr-fallback"></a>

## 2026-06-02 - home h1 ssr fallback

日期：2026-06-02

### 概览

这次更新修复了 GEO / SEO 审查中指出的首页 H1 可抓取性问题。首页现在在 Server Component 入口输出稳定的 H1、描述和三个核心功能卡片，让搜索引擎和 AI crawler 在不依赖客户端 hydration 的情况下也能读取核心产品语义。

- 新增 `HomeSeoFallback`，用三语初始翻译在 SSR HTML 中输出首页核心文案。
- 根首页 `/` 与 locale 首页 `/zh`、`/en`、`/ja` 都挂载同一 fallback，避免只修英文默认入口。
- 可见 hero 标题改为展示用 `div`，保留视觉效果，同时避免原始 HTML 中出现两个语义 H1。
- 外部 GEO / SEO 审查报告已标记 H1 问题完成。

### 前端 SEO fallback

- `frontend/src/components/home/HomeSeoFallback.tsx` 从 `getInitialTranslations(locale)` 读取三语文案，输出 `data-seo-home-fallback` 标记、H1、hero 描述和三个核心功能条目。
- `frontend/src/app/page.tsx` 在英文默认首页渲染 fallback 后再渲染现有 `HomePageContent`。
- `frontend/src/app/[locale]/page.tsx` 在 locale-pinned 首页使用 `pinnedLocale` 渲染同一 fallback。
- `frontend/src/components/home/HomePageClient.tsx` 将原客户端 `<h1>` 改为 `aria-hidden` 的展示标题，语义 H1 由 SSR fallback 统一承担。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次首页 H1 SSR fallback 更新记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-06-02-home-h1-ssr-fallback`。
- 首页底部“更新记录”三语 hint 改为首页 H1 / SEO fallback 主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。

### 影响文件

#### 前端

- `frontend/src/app/page.tsx`
- `frontend/src/app/[locale]/page.tsx`
- `frontend/src/components/home/HomePageClient.tsx`
- `frontend/src/components/home/HomeSeoFallback.tsx`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`

#### 文档

- `docs/changelog/CHANGELOG.md`
- `README.md`
- `README.zh-CN.md`
- `E:\Project Code\docs\01 - Projects\PicSpeak\07 - Analytics\2026-05-27 GEO-SEO 全面审查报告.md`

### 验证

- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run test` -> `50 passed`
- `cd frontend && npm run build`
- 本地 `next start -p 3027` 后抓取 `/` 与 `/zh` 原始 HTML，确认包含 `data-seo-home-fallback`，H1 数量为 1，且 H1 / 核心功能文案已出现在 SSR HTML。
- `/updates` 三语 JSON parse
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致
- `git diff --check`

---

<a id="2026-05-23-hardening-ci-accessibility"></a>

## 2026-05-23 - hardening ci accessibility

日期：2026-05-23

### 概览

这次更新把 PicSpeak 的安全、稳定性、可访问性和验证链路补齐成一组可持续维护的硬化基线。后端增加更严格的上传/照片 token 目的校验、请求审计边界、原子限流、HTTP 连接池和数据库索引；前端修复公开页 SEO 细节、生成图渲染和弹窗键盘焦点；项目也新增 GitHub Actions CI，并修正文档中与当前测试/环境入口不一致的地方。

- 后端 token 增加 purpose 绑定，上传确认和照片代理不再能混用签名 payload。
- 速率限制改为 PostgreSQL 原子 upsert，并补充 review / generation / billing 查询索引和 review task event 级联清理迁移。
- AI、Clerk、Google OAuth 和 image generation 调用统一走 urllib3 连接池，Docker 镜像改为 wheel builder + runtime slim 安装。
- 前端生成历史、生成详情、Prompt Library 和 Gallery 头像逐步迁移到 `next/image`，弹窗与菜单补齐 Escape / focus trap / menu role 支持。
- 新增 CI / PR CI 工作流，并把前端 Node 测试固化为 `npm run test`，清理 Node ESM 模块类型警告。
- README、前端说明和 SEO 审计记录对齐当前 Python 3.11、Next.js 15、`.env.local.example` 和最新全量测试结果。

### 后端硬化

- `app.core.security` 的签名与验签支持 `purpose`，上传确认 token 使用 `upload_confirm`，照片代理 token 使用 `photo_proxy`。
- 请求审计跳过上传和照片二进制路径，并只在小体积、非 multipart / binary 请求上截取有限 body，避免日志捕获大对象或敏感上传内容。
- 访客限流使用 `ON CONFLICT ... DO UPDATE ... WHERE hit_count < limit`，减少并发请求下的超限竞态。
- Clerk JWKS 验签改用 `cryptography` RSA 验证；Clerk、Google token 交换、AI 评图、生图与图片下载统一走 `urllib3` 池化请求。
- Worker 停止流程会等待已提交的 image generation future，并在超时后取消未完成任务。
- 新增 Alembic 迁移 `20260523_0003_review_hardening`，同步 `create_schema.sql` 的 review、generation、billing 索引与 `review_task_events` 级联外键。

### 前端与公开入口

- `/workspace` 改为 `noindex`，Blog canonical / `x-default` 指向英文 locale 入口，Open Graph locale 增加中英日映射。
- Header 语言切换和快捷菜单支持 `aria-haspopup`、`role="menu"`、Escape 关闭与焦点返回。
- Gallery 发布确认弹窗和图片放大层使用共享 `useModalFocusTrap`，避免键盘焦点跑出 modal。
- 生成页、生成历史、生成详情、Prompt Library 和 Gallery 头像使用 `next/image` 或 memo 化组件减少渲染与图片加载问题。
- 新增 `client-log` 统一前端错误记录入口，替换零散 `console.error` 调用。

### CI 与文档校准

- 新增 `.github/workflows/ci.yml` 和 `.github/workflows/pr-ci.yml`，覆盖后端 pytest、前端 test / typecheck / lint / build。
- 前端包声明 ESM，`next.config.js` 迁移为 `next.config.mjs`，`postcss.config.js` 迁移为 `postcss.config.cjs`，`npm run test` 不再输出 `MODULE_TYPELESS_PACKAGE_JSON`。
- README 和 README.zh-CN 的 Python 前置依赖更新为 3.11+，前端 env 示例路径更新为真实存在的 `frontend/.env.local.example`。
- `frontend/front.md` 从 Next.js 14 更新为 Next.js 15 + TypeScript；SEO 审计补充 2026-05-23 全量测试复检结果。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次 hardening / CI / accessibility 更新记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-05-23-hardening-ci-accessibility`。
- 首页底部“更新记录”三语 hint 改为本次安全硬化、CI 和可访问性主题。
- README / README.zh-CN 最新 changelog 链接更新到本次锚点。
- CLAUDE 项目说明中的前端检查命令同步为 `npm run test`。

### 影响文件

#### 后端

- `backend/app/core/security.py`
- `backend/app/core/config.py`
- `backend/app/core/http_client.py`
- `backend/app/main.py`
- `backend/app/api/routers/{auth_support,uploads,photos,gallery,gallery_support,generations,review_*,tasks}.py`
- `backend/app/services/{ai,clerk_auth,content_audit,guard,image_generation,lemonsqueezy,worker}.py`
- `backend/app/db/models.py`
- `backend/alembic/versions/20260523_0003_review_hardening.py`
- `backend/Dockerfile`
- `backend/requirements.txt`
- `create_schema.sql`
- `backend/tests/test_*.py`

#### 前端

- `frontend/package.json`
- `frontend/package-lock.json`
- `frontend/next.config.mjs`
- `frontend/postcss.config.cjs`
- `frontend/src/app/**`
- `frontend/src/components/**`
- `frontend/src/features/**`
- `frontend/src/lib/client-log.ts`
- `frontend/src/lib/hooks/useModalFocusTrap.ts`
- `frontend/test/*.test.ts`

#### CI 与文档

- `.github/workflows/ci.yml`
- `.github/workflows/pr-ci.yml`
- `docs/changelog/CHANGELOG.md`
- `frontend/src/content/updates/{zh,en,ja}.json`
- `frontend/src/lib/i18n-{zh,en,ja}.ts`
- `README.md`
- `README.zh-CN.md`
- `CLAUDE.md`
- `frontend/front.md`
- `docs/seo/seo-audit-2026-05-01.md`

### 验证

- `.\.venv\Scripts\python.exe -m pytest backend\tests -q` -> `179 passed, 8 subtests passed`
- `cd frontend && npm run test` -> `47 passed`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build` -> 生成 112 个静态页面
- `git diff --check`
- `/updates` 三语 JSON parse
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致

---

<a id="2026-05-14-legal-pages-static-assets"></a>

## 2026-05-14 - legal pages static assets

日期：2026-05-14

### 概览

这次更新补齐 PicSpeak 的公开法律页面，并修复本地预览中首页退化成无样式 HTML 的问题。用户现在可以从页脚进入隐私说明和服务条款；开发者在 `localhost:3000` 预览生产构建时，Next 静态 CSS / JS 不再被 Clerk middleware 拦截为 400。

- 新增 `/privacy` 隐私说明页和 `/terms` 服务条款页，覆盖照片、prompt、生成记录、账号、支付、公开分享、AI 输出和联系方式等说明。
- 页脚新增 Privacy / Terms 链接，并同步中文、英文、日文导航文案。
- sitemap 和 marketing shell 识别范围加入 `/privacy` 与 `/terms`，让两个公开页面使用正确外壳和索引配置。
- middleware 对 `/_next/` 和静态文件增加运行时短路，避免 Next 15 将 matcher 编译成全量路径后继续把静态资源送进 Clerk。
- 本地 production preview 中的 Vercel Analytics / Speed Insights 只在 `VERCEL_ENV=production` 时加载，避免 `next start` 出现无关 telemetry 404。

### 法律页面与公开入口

- `frontend/src/app/privacy/page.tsx` 和 `frontend/src/app/terms/page.tsx` 新增公开页面 metadata、Open Graph 和 Twitter metadata。
- `frontend/src/components/marketing/LegalPageContent.tsx` 复用同一个法律页组件，根据当前 locale 渲染隐私说明或服务条款内容。
- `frontend/src/components/layout/Footer.tsx` 改为可换行链接组，避免新增法律链接后在窄屏或较长语言下挤压布局。
- `frontend/src/app/sitemap.ts` 为 `/privacy` 和 `/terms` 增加 yearly sitemap 条目。

### 静态资源与本地预览稳定性

- `frontend/src/middleware.ts` 不再只 re-export proxy，而是在入口处先放行 `/_next/` 与常见静态文件扩展名，再把业务页面交给 Clerk proxy。
- 该修复覆盖浏览器实际请求路径，解决 CSS、JS、字体等 `/_next/static/...` 资源 400 导致首页无样式的问题。
- `frontend/src/app/layout.tsx` 将性能 telemetry 限定到 Vercel production 环境，减少本地生产预览噪声。

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次更新记录，`docPath` 指向 `docs/changelog/CHANGELOG.md#2026-05-14-legal-pages-static-assets`。
- 首页底部“更新记录”入口的三语 hint 改为隐私/条款页面与静态资源修复主题。
- README / README.zh-CN 的最新 changelog 链接更新到本次锚点。

### 影响文件

#### 前端

- `frontend/src/app/layout.tsx`
- `frontend/src/app/privacy/page.tsx`
- `frontend/src/app/terms/page.tsx`
- `frontend/src/app/sitemap.ts`
- `frontend/src/components/layout/Footer.tsx`
- `frontend/src/components/marketing/LegalPageContent.tsx`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/route-shell.ts`
- `frontend/src/middleware.ts`

#### 文档与更新记录

- `docs/changelog/CHANGELOG.md#2026-05-14-legal-pages-static-assets`
- `frontend/src/content/updates/zh.json`
- `frontend/src/content/updates/en.json`
- `frontend/src/content/updates/ja.json`
- `README.md`
- `README.zh-CN.md`

### 验证

- `node -e "const fs=require('fs'); for (const f of ['zh','en','ja']) JSON.parse(fs.readFileSync('frontend/src/content/updates/'+f+'.json','utf8'));"`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build`
- Playwright opened `http://localhost:3000/` and confirmed `/_next/static/...` CSS / JS requests returned 200 with 0 console errors.
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致。

---

<a id="2026-05-11-prompt-library-retake-health"></a>

## 2026-05-11 - prompt library retake health

日期：2026-05-11

### 概览

这次更新把 Prompt Library 从“看案例、套 prompt”推进到“看案例、带目标去练习、再做运营复盘”：AI Create 提示词案例扩展到 50 个，案例详情页可以直接把视觉目标带进工作台复拍；内容侧新增三语 prompt 工作流文章和外部实体信号检查清单；后端新增每日运营健康快照，集中汇总任务、成本、支付和公开内容抽查。

- Prompt Library 新增 20 个 GPT Image 2 案例及对应图片素材，覆盖摄影、海报、产品、UI 和实验视觉方向
- 案例详情页新增“作为复拍灵感 / Use for retake / 撮り直しに使う”入口，点击后会记录来源并把案例 ID、下一轮目标和目标维度带到 `/workspace`
- 工作台复拍目标卡现在可以展示 prompt example 或内容来源上下文，不再要求一定存在来源点评 ID
- Blog 三语内容新增 GPT Image 2 prompt 案例工作流文章，补充“如何把案例改写成真实拍摄参考”的站内长内容
- 后端新增运营健康快照服务和导出脚本，可按日期窗口汇总评图/生图任务、失败聚类、AI 成本、credits、支付 webhook 与公开长廊抽查

### Prompt Library 复拍链路

- `frontend/src/content/generation/prompt-examples.ts` 从 30 个案例扩展到 50 个案例，并新增对应 `frontend/public/generation-prompt-examples/*.jpg` 图片资产
- `/generate/prompts/[id]` 详情页新增第二个 CTA：用户既可以打开 AI Create，也可以把当前案例作为下一轮拍摄练习目标带入工作台
- 复拍 CTA 会通过 `content-conversion` 生成 `source=prompt_library`、`entrypoint=prompt_library_retake`、`prompt_example_id`、`next_shoot_action` 和 `next_shoot_dimension`
- 点击 AI Create 或复拍入口时会记录 prompt library 来源归因和产品事件，便于后续分析案例库对生成和复拍的贡献
- 工作台读取 `entrypoint`、`content_slug`、`gallery_review_id`、`prompt_example_id` 后，会把这些字段写入评图请求 metadata，并在提示卡里展示来源案例或内容来源

### 内容与 SEO/GEO 补充

- 三语 Blog 新增 `gpt-image-2-prompt-examples-workflow`，说明如何按意图选择 prompt 案例、抽取可复用结构、替换主体与限制条件，并用 PicSpeak 点评闭环验证参考图
- Blog 内容测试同步把三语文章数量从 6 调整到 7，确保 slug 顺序仍跨语言一致
- 新增 `docs/seo/2026-05-09-external-entity-signal-checklist.md`，固定 Search Console、llms.txt、外部引用候选和品牌实体一致性的每周检查项

### 运营健康快照

- 新增 `backend/app/services/operational_health.py`，用纯样本对象和数据库加载器构建运营健康快照
- 快照覆盖 review / generation 任务状态、stale pending / running、失败原因聚类、AI 成本、credits 消耗与发放、checkout 转化、webhook 处理和公开长廊缩略图/摘要抽查
- 新增 `backend/scripts/export_operational_health_snapshot.py`，默认导出 `docs/analytics/operational-health-snapshot.md`；数据库不可用时输出带说明的空窗口回退报告
- 后端测试覆盖快照聚合、告警状态、成本与 credits 指标、支付健康、公开内容抽查和 markdown 表格输出

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次更新记录，并指向本 changelog 锚点
- 首页底部“更新记录”入口三语 hint 改为 Prompt 案例复拍、运营健康和内容更新主题
- README / README.zh-CN 的最新 changelog 链接更新到本次锚点，并同步提示词案例库扩容与工作台复拍承接
- CLAUDE 项目说明补充运营健康快照导出脚本和后端服务定位

### 影响文件

#### 后端

- `backend/app/services/operational_health.py`
- `backend/scripts/export_operational_health_snapshot.py`
- `backend/tests/test_operational_health_service.py`

#### 前端

- `frontend/src/app/generate/prompts/[id]/PromptExampleContent.tsx`
- `frontend/src/app/workspace/page.tsx`
- `frontend/src/content/blog/zh.json`
- `frontend/src/content/blog/en.json`
- `frontend/src/content/blog/ja.json`
- `frontend/src/content/generation/prompt-examples.ts`
- `frontend/src/content/updates/zh.json`
- `frontend/src/content/updates/en.json`
- `frontend/src/content/updates/ja.json`
- `frontend/src/features/workspace/hooks/useReplayContext.ts`
- `frontend/src/lib/content-conversion.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/public/generation-prompt-examples/*.jpg`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-05-11-prompt-library-retake-health`
- `docs/seo/2026-05-09-external-entity-signal-checklist.md`
- `CLAUDE.md`
- `README.md`
- `README.zh-CN.md`

### 验证

- `node -e "const fs=require('fs'); for (const f of ['zh','en','ja']) JSON.parse(fs.readFileSync('frontend/src/content/updates/'+f+'.json','utf8'));"`
- `cd frontend && node --test test/blog-content.test.ts test/content-conversion.test.ts test/generation-prompt-examples.test.ts`
- `cd frontend && npm run typecheck`
- `cd backend && ..\.venv\Scripts\python.exe -m pytest tests/test_operational_health_service.py`
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致

---

<a id="2026-05-06-ai-create-checkout-analytics"></a>

## 2026-05-06 - ai create checkout analytics

日期：2026-05-06

### 概览

这次更新把 AI Create 的“案例发现 -> 一键套用 -> 生成 -> 额度承接 -> 复盘分析”链路接得更紧：用户从提示词库进入生成页时会自动带入案例 prompt 和推荐参数，额度不足时可以就地购买 credit pack 或对比 Pro，支付成功后也能回到刚才的任务或页面；运营侧则能拆出 Prompt Library 案例应用、复用生成、credits 耗尽承接和单位经济模型。

- Prompt Library 首页和案例详情页现在会带 `source`、`entrypoint` 与 `prompt_example_id` 跳转到 `/generate`，生成页会自动应用对应案例、模板、风格和尺寸
- AI Create 请求、任务 payload 和生成记录 metadata 会保留 `prompt_example_id` 与 `prompt_example_category`，便于追踪案例应用后的生成表现
- 生成页、生成任务失败页和点评详情里的参考图生成面板增加 credits 耗尽后的 credit pack checkout 入口，并记录 checkout 来源
- Pro checkout 与 credit pack checkout 会记住当前相对路径，支付成功页新增“回到刚才的位置”入口，减少购买后丢失上下文
- 产品分析新增 AI Create 入口拆分、Prompt example 应用漏斗、credit exhausted 承接、生成复用事件和 AI Create 单位经济模型

### AI Create 案例带入

- `/generate/prompts` 的主 CTA 会带 `source=prompt_library` 与 `entrypoint=prompt_library_home`
- `/generate/prompts/[id]` 的主 CTA 会携带对应 `prompt_example_id`，进入 `/generate` 后自动填入本地化 prompt、推荐 template、style 和 size
- 用户手动套用案例或通过 URL 预填案例时，前端统一记录 `generation_prompt_example_applied`，并附带案例分类、模板、触发方式和来源
- 切换模板时会清空已应用案例状态，避免用户改成普通模板后仍被误计为案例生成
- 发起生成和 credits 耗尽埋点会携带案例、模板、质量、尺寸和来源上下文

### 额度耗尽与 checkout 回流

- 生成页在 credits 耗尽时保留 credit pack CTA，并为 Free 用户补充 Pro 对比入口；质量门槛点击也会记录 `generation_upgrade_clicked`
- `/generation-tasks/[taskId]` 在 `IMAGE_GENERATION_CREDITS_EXHAUSTED` 失败状态下显示 credit pack checkout，用户无需回到额度页再补购
- `ReviewReferenceGenerationPanel` 捕获参考图生成里的额度耗尽错误，展示 credit pack checkout，并记录来自点评详情的承接来源
- `checkout-return` helper 用 sessionStorage 保存安全的相对返回路径，Pro checkout 和 credit pack checkout 都会在跳转前记录当前位置
- `/payment-success` 会消费返回路径并显示返回按钮；存在返回路径时，额度页入口降级为次要按钮

### 产品分析与单位经济模型

- 后端事件目录新增 `generation_prompt_example_applied` 和 `generation_reuse_clicked`，AI Create funnel 覆盖案例应用、结果复用、credit pack checkout 和 Pro 点击
- generation worker 在任务成功时记录 `generation_succeeded`，包含生成 ID、credits、成本、质量、尺寸、模板、案例和来源点评；失败时记录 `generation_failed` 与 failure stage
- LemonSqueezy credit pack 支付成功事件增加 `revenue_usd`，用于周报里的 revenue proxy
- `build_stage_a_snapshot()` 新增 `generation_unit_economics`，按质量/尺寸汇总成功生图、credits、成本、credit pack 订单、revenue proxy 和 gross margin proxy
- markdown 周报新增 AI Create 入口拆分、Prompt example 应用漏斗、Credit exhausted 承接和 AI Create 单位经济模型表格
- 产品分析测试覆盖新增事件目录、Prompt Library 应用、credit pack 承接、单位经济模型和 markdown 输出章节

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次更新记录，并指向本 changelog
- 首页底部“更新记录”入口三语 hint 改为 AI Create 案例、checkout 回流与分析更新主题
- README 与中文 README 的最新 changelog 链接更新到本次锚点
- CLAUDE 项目说明保留 changelog、`/updates` docPath 和外部 Update Logs 镜像同步要求

### 影响文件

#### 后端

- `backend/app/api/routers/generations.py`
- `backend/app/schemas.py`
- `backend/app/services/image_generation_task_processor.py`
- `backend/app/services/lemonsqueezy_webhooks.py`
- `backend/app/services/product_analytics.py`
- `backend/tests/test_product_analytics_service.py`

#### 前端

- `frontend/src/app/generate/page.tsx`
- `frontend/src/app/generate/prompts/PromptLibraryContent.tsx`
- `frontend/src/app/generate/prompts/[id]/PromptExampleContent.tsx`
- `frontend/src/app/generation-tasks/[taskId]/page.tsx`
- `frontend/src/app/generations/[generationId]/page.tsx`
- `frontend/src/app/payment-success/page.tsx`
- `frontend/src/features/reviews/components/ReviewReferenceGenerationPanel.tsx`
- `frontend/src/lib/checkout-return.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/pro-checkout.ts`
- `frontend/src/lib/product-analytics.ts`
- `frontend/src/lib/types.ts`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-05-06-ai-create-checkout-analytics`
- `docs/changelog/CHANGELOG_WORKFLOW.md`
- `CLAUDE.md`
- `README.md`
- `README.zh-CN.md`

### 验证

- `node -e "for (const f of ['zh','en','ja']) JSON.parse(require('fs').readFileSync(`frontend/src/content/updates/${f}.json`, 'utf8'));"`
- `cd backend && ..\.venv\Scripts\python.exe -m pytest tests/test_product_analytics_service.py`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`
- `Get-FileHash` 对比仓库 changelog / workflow 与外部 Update Logs 副本 SHA256 一致

---

<a id="2026-05-04-analytics-retake-waiting-reader"></a>

## 2026-05-04 - analytics retake waiting reader

日期：2026-05-04

### 概览

这次更新把 PicSpeak 的“拍后反馈 -> 下一轮行动 -> 数据复盘”链路补得更完整：用户在点评结果里可以把具体改进动作带回工作台，等待 AI 点评或 AI 生图时可以直接在右侧窗口阅读全文；运营侧则能在产品分析周报里看到 AI Create、Prompt Library、复拍贡献、locale 和数据健康拆分。

- 评图和生图任务等待页新增右侧 Blog 阅读窗口，窗口内可切换推荐文章并阅读全文，不再需要跳转离开等待页
- 点评详情页的下一轮拍摄清单现在会识别构图、光线、色彩、感染力或技术维度，并把选中的动作带回工作台
- 工作台支持携带来源点评、复拍意图、下一轮动作、维度和来源生成图信息，后续评图事件会写入这些上下文
- 评图历史页新增“下一轮练习”主题，Free 使用最近窗口，Pro 使用已加载的长周期记录
- 产品分析后端新增 AI Create 漏斗、Prompt Library 来源、复拍贡献、locale 拆分和数据健康检查，并提供产品经营周报导出脚本

### 等待页内嵌阅读

- 新增 `WaitingBlogWindow` 组件，复用现有三语 Blog bundle，在任务等待侧栏中渲染文章切换按钮、文章 intro、核心结论、章节正文和 bullet 列表
- `/tasks/[taskId]` 和 `/generation-tasks/[taskId]` 在非失败、无错误的等待状态下使用双栏布局：左侧保留原有进度和等待提示，右侧显示内嵌阅读器
- 等待阅读窗口针对评图与生图分别挑选不同文章主题，让评图等待更偏构图/光线/色彩检查，让生图等待更偏复拍计划和 prompt 方向整理
- 补充中英日等待阅读文案，并移除跳转式“打开文章 / 查看全部”交互，避免用户等待过程中离开任务页

### 复拍与成长闭环

- `buildNextShootChecklist()` 会为每条建议推断关联维度，优先从建议文本里的关键词识别，无法识别时回落到当前评分最低的维度
- 点评详情的成长面板新增“带到工作台”按钮；点击后会携带来源点评、复拍意图、动作文本和维度进入 `/workspace`
- “上传新照片再评一次”会默认带入第一条下一轮动作，并记录 `next_shoot_action_clicked` 事件，区分 checklist 触发和新照片面板触发
- 工作台新增复拍目标提示卡，展示来源点评、重点维度和本轮要验证的动作；发起评图时同步写入来源点评、复拍意图、动作、维度和来源生成图上下文
- 同图重跑会标记为 `same_photo_fix`，新照片复拍会标记为 `new_photo_retake`，便于后端周报区分复拍贡献
- 点评详情页在存在 `source_review_id` 时显示来源点评上下文，并提供回到来源点评的对照入口
- 评图历史页新增下一轮练习主题：根据趋势决定 recover / stabilize / extend，并在没有反复低于 7 分的弱项时使用平均最低维度作为练习候选

### 产品分析与周报

- 产品分析事件目录新增 `prompt_library_viewed` 与 `next_shoot_action_clicked`，并把 `prompt_library` 纳入来源归因和内容转化周报
- `build_stage_a_snapshot()` 现在输出 AI Create 漏斗、locale 拆分、复拍贡献和数据健康检查，markdown 渲染同步增加对应章节
- AI Create 漏斗覆盖 page view、Prompt Library、模板选择、prompt 打开、生成请求、成功、失败、下载、复拍使用、额度耗尽和 credit pack checkout
- 复拍贡献拆分会统计整体评图、复拍/再分析评图、生成图用于复拍，以及 same-photo fix / new-photo retake 的下一轮动作点击
- locale 拆分按 zh / en / ja / unknown 统计活跃用户、工作台进入、评图、生图和 checkout
- 新增 `backend/scripts/export_product_analytics_weekly_report.py`，用于从数据库导出产品经营周报；数据库不可用时会生成带说明的空窗口回退报告

### 首页更新记录同步

- `/updates` 三语 JSON 新增本次更新记录，并指向本 changelog
- 首页底部“更新记录”入口三语 hint 改为产品分析、复拍练习和等待阅读窗口主题
- README 与 Claude 项目说明同步补充本次新增的产品经营周报脚本、复拍目标回流、等待页内嵌阅读和最新 changelog 链接

### 影响文件

#### 后端

- `backend/app/services/product_analytics.py`
- `backend/scripts/export_product_analytics_weekly_report.py`
- `backend/tests/test_product_analytics_service.py`

#### 前端

- `frontend/src/app/account/reviews/page.tsx`
- `frontend/src/app/generation-tasks/[taskId]/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/app/tasks/[taskId]/page.tsx`
- `frontend/src/app/workspace/page.tsx`
- `frontend/src/components/blog/WaitingBlogWindow.tsx`
- `frontend/src/features/reviews/components/ReviewGrowthLoopPanel.tsx`
- `frontend/src/features/reviews/hooks/useReviewActions.ts`
- `frontend/src/features/workspace/components/ModePicker.tsx`
- `frontend/src/features/workspace/components/ReplayBanner.tsx`
- `frontend/src/features/workspace/hooks/useReplayContext.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/product-analytics.ts`
- `frontend/src/lib/review-growth.ts`
- `frontend/src/lib/types.ts`

#### 测试与文档

- `frontend/test/review-growth.test.ts`
- `frontend/src/content/updates/zh.json`
- `frontend/src/content/updates/en.json`
- `frontend/src/content/updates/ja.json`
- `docs/changelog/CHANGELOG.md#2026-05-04-analytics-retake-waiting-reader`
- `CLAUDE.md`
- `README.md`
- `README.zh-CN.md`

### 验证

- `cd backend && ..\.venv\Scripts\python.exe -m pytest tests/test_product_analytics_service.py`
- `cd frontend && node --test .\test\*.test.ts`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build`
- `Get-FileHash` 对比仓库 changelog 与外部归档副本 SHA256 一致

---

<a id="2026-05-01-seo-og-gallery-prompt-library"></a>

## 2026-05-01 - seo og gallery prompt library

日期：2026-05-01

### 概览

这次更新围绕 PicSpeak 的公开内容可索引性和 AI 搜索可见性展开：在完成全量 SEO / GEO 审计后，把 AI 摄影点评、AI Create 生图和公开长廊三条产品线统一到 metadata、sitemap、llms.txt、结构化数据和站内更新入口中。

- 新增真实产品 Open Graph 图，尺寸为 `1200x630`，同时呈现 AI critique、AI Create 和 gallery example
- `/gallery` 从纯客户端页面改为服务端可见的公开摘要加客户端长廊交互，降低抓取器只看到空壳的风险
- 新增 `/generate/prompts` 和 30 个静态提示词案例页，承接 “GPT Image 2 prompt examples” 等长尾搜索意图
- 修正多语言 locale 初始化、语言切换、hreflang、sitemap 和私有生成页 noindex 边界
- 补齐 SEO / i18n / prompt library 回归测试，并修复 Node 测试里的 TypeScript 扩展名解析问题

### SEO / GEO 与索引边界

- 新增 `docs/seo/seo-audit-2026-05-01.md`，记录技术 SEO、多语言 hreflang、结构化数据、AI 可引用性和索引策略的全量审计结果
- `siteConfig` 的站点标题、描述、关键词和 OG 配置扩展到“AI 摄影点评 + GPT Image 2 视觉参考生成”双产品面
- `frontend/public/og-product.png` 替换原先只偏 logo 的社交预览资产，明确覆盖点评、生图和长廊示例
- `/generate` 新增独立 metadata、Open Graph、Twitter card 和 `SoftwareApplication` JSON-LD
- `/generation-tasks/[taskId]` 与 `/generations/[generationId]` 新增 noindex layout，避免任务流和登录态结果页被误索引
- `robots.ts`、`sitemap.ts`、`llms.ts` 与 `frontend/public/llms.txt` 同步更新，明确公开入口、AI crawler 访问策略、价格口径和引用说明
- sitemap 覆盖 `/generate`、`/generate/prompts`、30 个提示词详情页、根博客 canonical 和公开功能页 canonical，同时修正非等价页面错误 hreflang

### Gallery 服务端首屏摘要

- `/gallery` 改为服务端页面包装，先输出 `CollectionPage` JSON-LD 和静态 SEO hero，再挂载原有客户端长廊功能
- 新增 `GallerySeoHero` 和三语 `gallery-seo-copy`，让首屏在数据接口加载前也能提供可读的点评案例摘要
- Gallery metadata 改为单页 canonical / x-default，避免把混合语言公共页误标成 `/zh`、`/en`、`/ja` 的等价页面
- 静态摘要文案覆盖五维评分卡、长廊到练习闭环、摄影学习档案，并保留进入点评和提示词案例页的入口

### AI Create Prompt Library

- 新增 `/generate/prompts` 可索引提示词库首页，按 photography、portrait、poster、product、ui、experimental 等分类输出静态案例卡
- 新增 `/generate/prompts/[id]` 静态详情页，30 个 GPT Image 2 案例都带独立 metadata、canonical、示例图、来源署名、完整 prompt 和 `CreativeWork` JSON-LD
- AI Create 页面里的示例库卡片增加 crawlable 详情页入口，用户仍可在产品内继续套用案例生成
- `prompt-examples.ts` 新增本地化标题、分类标签、摘要截断和案例读取 helper，保护中英日可见标题不再出现编码异常

### 多语言与运行时一致性

- locale 逻辑统一支持 `zh`、`en`、`ja`，并通过 `picspeak-locale` cookie 与请求头把用户语言偏好传给服务端首屏
- `AppProviders` 支持接收服务端初始 locale 与翻译包，根 layout 按请求语言设置 `html lang`
- Header 语言切换在非 locale 路由上也会刷新页面，确保 `/gallery`、`/generate/prompts` 这类单 URL 页面立即显示目标语言
- 修复内容转换、Pro 转化和多语言测试依赖的 `.ts` extensionless import，避免全量 Node 测试在 ESM 解析阶段失败

### 首页更新记录同步

- `/updates` 三语 JSON 已新增本次更新记录，并指向本 changelog
- 首页底部“更新记录”入口三语 hint 已从运行时迁移更新切换到本次 SEO、OG、长廊和提示词库主题
- README 与 Claude 项目说明同步补充 AI Create prompt library、公开 SEO/GEO 入口和最新 changelog 链接

### 影响文件

#### 前端

- `frontend/public/og-product.png`
- `frontend/public/llms.txt`
- `frontend/scripts/generate-og-product.ps1`
- `frontend/src/app/generate/layout.tsx`
- `frontend/src/app/generate/prompts/page.tsx`
- `frontend/src/app/generate/prompts/[id]/page.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/gallery/layout.tsx`
- `frontend/src/app/generation-tasks/[taskId]/layout.tsx`
- `frontend/src/app/generations/[generationId]/layout.tsx`
- `frontend/src/app/layout.tsx`
- `frontend/src/app/robots.ts`
- `frontend/src/app/sitemap.ts`
- `frontend/src/components/gallery/GallerySeoHero.tsx`
- `frontend/src/components/home/HomePageClient.tsx`
- `frontend/src/components/layout/HeaderControls.tsx`
- `frontend/src/components/providers/AppProviders.tsx`
- `frontend/src/content/generation/prompt-examples.ts`
- `frontend/src/content/updates/zh.json`
- `frontend/src/content/updates/en.json`
- `frontend/src/content/updates/ja.json`
- `frontend/src/features/generations/components/PromptExampleGallery.tsx`
- `frontend/src/lib/gallery-seo-copy.ts`
- `frontend/src/lib/i18n.tsx`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/llms.ts`
- `frontend/src/lib/locale.ts`
- `frontend/src/lib/seo.ts`
- `frontend/src/lib/site.ts`
- `frontend/src/proxy.ts`

#### 测试

- `frontend/test/gallery-seo-copy.test.ts`
- `frontend/test/generation-prompt-examples.test.ts`
- `frontend/test/seo-alternates.test.ts`
- `frontend/test/seo-assets.test.ts`
- `frontend/tsconfig.json`
- `frontend/tsconfig.typecheck.json`

#### 文档

- `docs/seo/seo-audit-2026-05-01.md`
- `docs/changelog/CHANGELOG.md#2026-05-01-seo-og-gallery-prompt-library`
- `CLAUDE.md`
- `README.md`
- `README.zh-CN.md`

### 验证

- `cd frontend && node --test "test/*.test.ts" "src/features/generations/*.test.ts"`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build`
- `cd backend && ..\.venv\Scripts\python.exe -m pytest`
- 本地 HTML 抽查：设置 `picspeak-locale=zh` 后，`/gallery` 首屏包含中文静态摘要，`/generate/prompts` 包含中文 GPT Image 2 提示词案例标题
- `Get-FileHash` 对比仓库 changelog 与外部归档副本 SHA256 一致

---

<a id="2026-04-28-runtime-migrations-and-stability"></a>

## 2026-04-28 - runtime migrations and stability

日期：2026-04-28

### 概览

这次更新把运行时数据库维护从散落的手写建表/补列逻辑收拢到 Alembic 迁移，并补上认证、游客创建、审计日志、AI 生图下载、公开长廊推荐和前端本地化默认值上的稳定性修正。用户可感知到的结果是博客阅读数、公开长廊推荐、AI 生图历史/下载、首页语言和演示点评文案更稳定；部署侧则获得可重复执行的 schema 迁移和更明确的连接池配置。

- 后端运行时 schema 改由 Alembic baseline 与增量迁移管理，`ensure_runtime_schema()` 会升级到 head
- 游客创建、登录时间刷新、请求审计、转发 IP、Cloud Tasks secret 和 JWT 解析补上低风险加固
- 博客阅读数、公开长廊推荐、图片生成分页/下载、评图详情查询和重复上传判断改为更稳定的实现
- 前端 API base、WebSocket、OAuth、下载链接统一构造，生产环境缺少 API 地址会在构建期暴露
- 首页语言默认、`html lang`、三语演示点评和图片处理工具补齐回归保护

### 数据库迁移与运行时基础设施

- 新增 `backend/alembic.ini`、`backend/alembic/env.py` 和两份 `20260428` 迁移，建立当前运行时 schema baseline，并单独补上公开长廊与用量流水的低风险索引
- `backend/app/db/bootstrap.py` 不再维护一长串手写 DDL，而是通过 Alembic `upgrade head` 完成 runtime schema 检查
- `backend/app/db/models.py` 同步补齐 gallery 推荐索引、usage ledger 索引、`updated_at` 的 `onupdate` 行为，并把 Numeric 字段类型标注调整为 `Decimal`
- `backend/app/db/session.py` 增加非 SQLite 连接池参数，`backend/app/core/config.py` 提供 pool size、overflow、recycle 配置项
- `README.md` 与 `README.zh-CN.md` 从手动执行 `create_schema.sql` 改为安装依赖后运行 `python scripts/ensure_runtime_schema.py` 或 `alembic upgrade head`

### API 稳定性与安全

- 游客 token TTL 调整为 14 天，游客创建新增独立分钟级限速，登录时间刷新增加 5 分钟间隔，减少依赖阶段的重复写入
- 请求中的当前用户 public id 统一通过 `backend/app/api/request_state.py` 读写，错误日志、审计日志、Clerk/Lemon Squeezy webhook 都复用同一入口
- 审计日志的 fire-and-forget 写入现在会登记任务并在应用关闭时等待或取消，避免后台任务静默遗留
- `X-Forwarded-For` 只接受合法首个 IP，Cloud Tasks secret 使用 `secrets.compare_digest`，JWT 分段解析不再被额外分隔符误判为 malformed
- 博客阅读数改为 PostgreSQL upsert，公开长廊推荐百分位改为数据库窗口函数，图片生成历史游标改为 `created_at|id` 稳定游标并兼容旧 public id 游标
- AI 生图下载会校验对象 `ContentLength`，超出配置上限或大小未知时返回明确错误，同时响应带回 `Content-Length`
- 评图详情和公开分享查询合并照片与用户 join，上传重复检测只复用 READY 照片，避免被 REJECTED 记录挡住重新上传

### 前端语言、入口与图片处理

- `frontend/src/lib/api.ts` 统一构造 API、下载、WebSocket 和 Google OAuth 地址，支持 `NEXT_PUBLIC_API_URL` 已带 `/api` 或 `/api/v1` 的部署形态
- `frontend/src/proxy.ts` 按 URL 语言段写入 `x-picspeak-locale`，`frontend/src/app/layout.tsx` 用该值设置 `html lang`
- i18n 默认语言改为英文，路径语言优先于本地偏好，并通过 `picspeak-locale-sync` 事件同步未固定语言路由
- 新增 `frontend/src/lib/locale.ts` 统一 locale normalize 逻辑，`content-conversion` 与 `pro-conversion` 不再各自维护一份
- 首页演示图支持 `NEXT_PUBLIC_DEMO_IMAGE_URL` 覆盖，中文/日文演示点评文案补齐并修复日文乱码式措辞
- 新增 `frontend/src/lib/canvas.ts` 复用 canvas blob 转换；压缩流程限制 resize pass，EXIF 扫描上限提升到 1 MB，缩略图缓存失败会输出可诊断 warning
- Pro checkout 遇到已开通状态会直接转到账户用量页，主题切换和 outside-click hook 也收紧 hydration 与闭包行为

### 首页更新记录同步

- `/updates` 最新条目已写入 `frontend/src/content/updates/zh.json`、`frontend/src/content/updates/en.json` 和 `frontend/src/content/updates/ja.json`
- 首页底部“更新记录”提示已通过 `frontend/src/lib/i18n-zh.ts`、`frontend/src/lib/i18n-en.ts` 和 `frontend/src/lib/i18n-ja.ts` 指向本次“运行时迁移与稳定性”主题
- 本次更新文档路径为 `docs/changelog/CHANGELOG.md#2026-04-28-runtime-migrations-and-stability`

### 影响文件

#### 后端

- `backend/alembic.ini`
- `backend/alembic/env.py`
- `backend/alembic/versions/20260428_0001_baseline_runtime_schema.py`
- `backend/alembic/versions/20260428_0002_low_risk_indexes.py`
- `backend/app/api/deps.py`
- `backend/app/api/request_state.py`
- `backend/app/api/routers/auth.py`
- `backend/app/api/routers/auth_support.py`
- `backend/app/api/routers/billing.py`
- `backend/app/api/routers/blog.py`
- `backend/app/api/routers/gallery_support.py`
- `backend/app/api/routers/generations.py`
- `backend/app/api/routers/review_queries.py`
- `backend/app/api/routers/tasks.py`
- `backend/app/api/routers/uploads.py`
- `backend/app/api/routers/webhooks.py`
- `backend/app/core/config.py`
- `backend/app/core/network.py`
- `backend/app/core/security.py`
- `backend/app/db/bootstrap.py`
- `backend/app/db/models.py`
- `backend/app/db/session.py`
- `backend/app/main.py`
- `backend/app/services/guard.py`
- `backend/requirements.txt`
- `create_schema.sql`

#### 前端

- `frontend/.env.local.example`
- `frontend/src/app/layout.tsx`
- `frontend/src/content/updates/en.json`
- `frontend/src/content/updates/ja.json`
- `frontend/src/content/updates/zh.json`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/auth-context.tsx`
- `frontend/src/lib/canvas.ts`
- `frontend/src/lib/compress.ts`
- `frontend/src/lib/content-conversion.ts`
- `frontend/src/lib/demo-review.ts`
- `frontend/src/lib/exif.ts`
- `frontend/src/lib/hooks/useOnClickOutside.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-initial.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n.tsx`
- `frontend/src/lib/locale.ts`
- `frontend/src/lib/pro-checkout.ts`
- `frontend/src/lib/pro-conversion.ts`
- `frontend/src/lib/review-thumbnail-cache.ts`
- `frontend/src/lib/theme-context.tsx`
- `frontend/src/proxy.ts`

#### 测试与文档

- `backend/tests/test_alembic_bootstrap.py`
- `backend/tests/test_api_surface_regressions.py`
- `backend/tests/test_auth_transaction_helpers.py`
- `backend/tests/test_blog_post_views.py`
- `backend/tests/test_image_generation_routes.py`
- `backend/tests/test_low_risk_regressions.py`
- `backend/tests/test_public_gallery_route.py`
- `frontend/test/demo-review.test.ts`
- `frontend/test/locale-default.test.ts`
- `README.md`
- `README.zh-CN.md`
- `docs/changelog/CHANGELOG.md#2026-04-28-runtime-migrations-and-stability`

### 验证

- `cd backend && ..\.venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py"`
- `cd frontend && npm exec -- tsx --test test/demo-review.test.ts test/locale-default.test.ts`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build`

---

<a id="2026-04-27-gpt-image2-prompt-gallery"></a>

## 2026-04-27 - gpt image2 prompt gallery

日期：2026-04-27

### 概览

这次更新把 GPT-Image-2 的精选 prompt 案例接入到 AI 创作页，让用户可以先浏览带示例图的高质量结构，再一键填入生成表单继续微调。案例内容保持来源仓库原文，不额外改写 prompt，并把作者、来源链接、多语言标题和静态示例图一起纳入产品内置库。

- `/generate` 新增「精选 GPT-Image-2 提示词」子版块，覆盖摄影、人像、海报、产品商业、UI 信息图和实验视觉方向
- 主 prompt 输入框下方先展示质量、比例、风格和负面提示词控制，再展示精选案例库，生成参数与案例浏览的顺序更贴近实际操作
- 案例支持分类筛选、查看来源、复制 prompt 和一键填入当前生成表单
- prompt、标题和来源信息集中维护在结构化数据文件中，示例图复制到 `public` 静态目录并补充 NOTICE
- 新增测试覆盖案例数量、图片资源、模板 key、画幅、来源链接和基础内容完整性

### AI 创作提示词库

- 新增 `PromptExampleGallery` 组件，在 AI 创作页内展示 30 个精选 GPT-Image-2 案例
- 案例卡片包含示例图、分类、标题、作者、原始来源入口、prompt 摘要、复制按钮和「使用提示词」按钮
- 使用案例时会填入当前 locale 对应的 prompt，同时同步推荐模板、风格和画幅，不改变后端生图任务流程
- 为避免模板切换覆盖案例 prompt，生成页增加一次性跳过模板 prompt 同步的保护逻辑

### 内容来源与多语言

- 新增 `frontend/src/content/generation/prompt-examples.ts`，集中维护案例 ID、分类、作者、来源链接、静态图路径、三语标题、三语 prompt、推荐模板、风格和画幅
- prompt 文本按来源仓库原文保留，不做产品侧改写；中文和日文 README 中原本为英文的 prompt 也继续保留英文原文
- 示例图复制到 `frontend/public/generation-prompt-examples/`，前端通过 `/generation-prompt-examples/...jpg` 访问
- 新增 `NOTICE.md` 说明案例与图片来源于 `EvoLinkAI/awesome-gpt-image-2-prompts`，并保留 Apache-2.0 许可说明
- 三语界面文案补齐提示词库标题、分类、复制、来源和使用按钮文案

### 首页更新记录同步

- `/updates` 数据已在 `frontend/src/content/updates/zh.json`、`frontend/src/content/updates/en.json`、`frontend/src/content/updates/ja.json` 的首位新增本次更新
- 首页底部「更新记录」入口的三语 hint 已同步指向本次「精选 GPT-Image-2 提示词库」更新
- 当前仓库的 updates 数据实际由 JSON bundle 驱动，`frontend/src/lib/updates-data.ts` 只负责加载这些 bundle，因此本次同步点落在 `frontend/src/content/updates/*.json`

### 影响文件

#### 前端

- `frontend/src/app/generate/page.tsx`
- `frontend/src/features/generations/components/PromptExampleGallery.tsx`
- `frontend/src/content/generation/prompt-examples.ts`
- `frontend/src/content/updates/zh.json`
- `frontend/src/content/updates/en.json`
- `frontend/src/content/updates/ja.json`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/public/generation-prompt-examples/`

#### 测试

- `frontend/test/generation-prompt-examples.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-04-27-gpt-image2-prompt-gallery`

### 验证

- `cd frontend && node --test test/generation-prompt-examples.test.ts`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build`

---

<a id="2026-04-26-content-bundles-and-home-ssr"></a>

## 2026-04-26 - content bundles and home ssr

日期：2026-04-26

### 概览

这次更新把首页、博客、更新记录和评图说明从“大文件内联内容”整理成更容易维护的数据与组件边界，同时让首页在根路由和多语言路由下都能带着初始翻译内容渲染。后端同步收紧 AI 评图 prompt 模块与生图任务状态读取，避免只读查询触发事务提交。

- 首页主体从 `app/page.tsx` 抽成 `HomePageClient`，根路由默认带英文初始翻译，多语言首页带对应语种初始翻译
- Blog、Updates 和评图维度说明迁入 `src/content` JSON bundle，页面读取逻辑保持原有公开内容但更容易校验
- Header 和 MarketingHeader 复用统一的右侧控制区，语言、主题、登录态与快捷入口逻辑集中维护
- 应用 Provider 增加错误边界，认证 ready 等待从轮询改为 waiter 集合，减少页面挂起时的无效轮询
- 后端 AI prompt 抽到 `ai_prompts.py`，生成任务状态读取不再 commit，新建 pending 生图任务以 `next_attempt_at = null` 立即等待认领

### 首页与多语言渲染

- `frontend/src/app/page.tsx` 现在只负责根路由包装，使用 `I18nProvider defaultLocale="en"` 和 `getInitialTranslations('en')` 提供首屏英文内容
- `frontend/src/app/[locale]/page.tsx` 改为 async page，读取路由参数后传入对应语种的 `initialMessages`
- 首页实际 UI、结构化数据、FAQ、创作入口、额度区、联系方式与更新记录入口迁入 `frontend/src/components/home/HomePageClient.tsx`
- 首页底部仍保留 Blog 与 Updates 两个入口，Updates 的最新提示通过三语 `updates_hint_latest` 文案同步到本次主题

### 内容 bundle 与 SEO 数据

- `frontend/src/lib/blog-data.ts` 从 `frontend/src/content/blog/{zh,en,ja}.json` 读取 Blog UI 与文章正文，避免 1300 行内联内容堆在代码文件里
- `frontend/src/lib/updates-data.ts` 从 `frontend/src/content/updates/{zh,en,ja}.json` 读取更新记录，并返回 entry / section / items 的拷贝，避免调用方误改共享数据
- `frontend/src/lib/review-page-copy.ts` 将题材维度说明迁到 `frontend/src/content/review/dim-descriptions.json`
- Blog 文章页的 JSON-LD 补充 `abstract`、真实 `inLanguage`、OG image、免费访问标记和关键词 `about` 结构
- Sitemap 生成 Blog URL 时按各 locale 分别读取文章列表，避免只用英文 slug 数据推导全部语言

### 导航、容错与认证稳定性

- `frontend/src/components/layout/HeaderControls.tsx` 集中承载语言切换、主题切换、快捷菜单、登录/注册、用户菜单和 legacy logout
- `Header.tsx` 与 `MarketingHeader.tsx` 复用 `HeaderRightControls`，减少两套 header 的重复逻辑
- MarketingHeader 的桌面与移动导航把原 affiliate 入口替换为 Usage / Quota，方便用户直接查看额度
- `AppProviders` 外层加入 `AppErrorBoundary`，出现客户端渲染错误时展示三语重试界面，而不是让整页静默崩掉
- `auth-context` 的 `waitForReady` 改为注册一次性 waiter，并保留 10 秒兜底 timeout，替代 25ms interval 轮询

### 后端 AI 与生图任务

- `backend/app/services/ai.py` 保留请求、评分和响应处理逻辑，prompt 常量与构造函数迁入 `backend/app/services/ai_prompts.py`
- `GET /generation-tasks/{task_id}` 查询状态时移除多余 `db.commit()`，只读接口不会再提交当前 session
- `make_generation_task` 创建 pending 任务时将 `next_attempt_at` 设为 `None`，与 claim 逻辑的 immediate claim 语义对齐
- 后端测试补上“读取任务状态不 commit”和“新建任务 next_attempt_at 为空”的回归用例

### 首页更新记录同步

- `/updates` 最新一条记录已同步到本次“内容 bundle、首页 SSR 翻译与任务稳定性”更新
- 首页底部“更新记录”提示文案已改为指向本次内容架构与首页渲染更新

### 影响文件

#### 后端

- `backend/app/api/routers/generations.py`
- `backend/app/db/session.py`
- `backend/app/services/ai.py`
- `backend/app/services/ai_prompts.py`
- `backend/app/services/image_generation_task_processor.py`
- `backend/tests/test_image_generation_routes.py`
- `backend/tests/test_image_generation_task_processor.py`

#### 前端

- `frontend/src/app/page.tsx`
- `frontend/src/app/[locale]/page.tsx`
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx`
- `frontend/src/app/sitemap.ts`
- `frontend/src/components/home/HomePageClient.tsx`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/HeaderControls.tsx`
- `frontend/src/components/layout/MarketingHeader.tsx`
- `frontend/src/components/providers/AppErrorBoundary.tsx`
- `frontend/src/components/providers/AppProviders.tsx`
- `frontend/src/lib/auth-context.tsx`
- `frontend/src/lib/blog-data.ts`
- `frontend/src/lib/i18n.tsx`
- `frontend/src/lib/i18n-initial.ts`
- `frontend/src/lib/review-page-copy.ts`
- `frontend/src/lib/updates-data.ts`
- `frontend/src/content/blog/en.json`
- `frontend/src/content/blog/ja.json`
- `frontend/src/content/blog/zh.json`
- `frontend/src/content/review/dim-descriptions.json`
- `frontend/src/content/updates/en.json`
- `frontend/src/content/updates/ja.json`
- `frontend/src/content/updates/zh.json`
- `frontend/test/blog-content.test.ts`
- `frontend/test/content-bundles.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-04-26-content-bundles-and-home-ssr`

### 验证

- `.\.venv\Scripts\python.exe -m unittest discover -s backend/tests -p "test_image_generation_*.py"`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`

---

<a id="2026-04-25-ai-image-generation-and-credits"></a>

## 2026-04-25 - ai image generation and credits

日期：2026-04-25

### 概览

这次更新把 PicSpeak 从“上传照片后获得点评”扩展到“先生成视觉参考，再回到摄影工作流复拍和复盘”。用户现在可以在独立 AI 创作页生成图片，也可以从点评详情里根据原图建议生成下一次拍摄参考；同时新增生图额度、额度包购买、兑换码和后台任务处理链路，保证生成结果可排队、可追踪、可下载、可复用。

- 新增 `/generate` AI 创作页，支持模板、提示词、画幅、质量和风格选择
- 点评详情页新增“参考图生成”模块，可根据原评图建议生成复拍、构图、光线或色彩参考
- 新增生成任务页、生成详情页和账户内生成历史页，覆盖排队、结果查看、下载、复制提示词、再次生成和回到工作台
- 后端新增生图任务、生成图片数据表、OpenAI 兼容生图客户端、对象存储保存、失败重试和生成额度扣减
- 计费链路新增 AI 生图额度快照、30 点兑换码、300 点额度包结账和中文一次性 Pro 购买支持
- 首页、Header、Usage、Pro 卡片、Blog、Gallery 等入口同步露出 AI 创作和生图额度信息

### AI 创作与复拍参考

- `frontend/src/app/generate/page.tsx` 提供独立 AI 创作页，用户可选择摄影灵感、社媒配图、人像头像、产品场景、空间氛围和色彩 moodboard 等模板
- 创作页会从后端拉取真实 credits table，前端不再硬编码各质量和画幅的点数
- 生成任务提交后跳转 `/generation-tasks/{taskId}` 轮询状态，成功后自动进入 `/generations/{generationId}`
- 生成详情页支持下载、复制提示词、再次生成，并可将生成图作为复拍灵感带回 `/workspace`
- `frontend/src/features/reviews/components/ReviewReferenceGenerationPanel.tsx` 接入点评详情页，让用户按复拍、构图、光线和色彩意图生成下一轮拍摄参考
- Blog、Gallery 和首页入口会带上来源参数进入 AI 创作页，便于后续分析内容入口转化

### 生图后端、额度与任务处理

- 新增 `/generations/templates`、`/generations`、`/generation-tasks/{taskId}`、`/generations/{generationId}`、`/me/generations`、下载、删除和 reuse 等 API
- `image_generation_tasks` 记录排队、运行、重试、进度、错误和来源点评；`generated_images` 记录对象存储位置、模型、质量、画幅、成本和点数
- Worker 会在处理评图任务之外并发提交生图任务，避免长时间生图请求阻塞评图主循环
- OpenAI 兼容客户端支持普通生成、参考图编辑、APIMart 任务轮询、base64 响应解析和生成图下载
- 生图点数按质量与画幅计价，参考图额外加点；成功保存后写入 `usage_ledger`，失败不扣点
- `/me/usage` 现在返回 `generation_credits`，Usage 页面展示本月总量、已用和剩余点数

### 计费、兑换码与本地化入口

- 新增 `PICSPEAKART` 兑换码，可为已登录用户发放 30 个 AI 生图点数，并防止同用户重复兑换
- 新增 300 点生图额度包 checkout API，Lemon Squeezy webhook 会按订单幂等发放点数
- 中文 Pro checkout 支持一次性 30 天 Pro 购买，通过签名 token 在 webhook 中校验并开通
- Header、MarketingHeader、首页 Pro 卡、HomeCheckoutButton、Usage 页面和 ProPromoCard 同步更新 AI 创作、额度和购买文案
- `frontend/src/lib/i18n-zh.ts`、`i18n-en.ts`、`i18n-ja.ts` 新增三语 AI 创作、生成任务、生成详情、额度包和兑换码文案

### 首页更新记录同步

- `/updates` 最新一条记录同步为本次“AI 创作、生图额度与复拍参考”更新
- 首页底部“更新记录”提示文案同步指向 AI 创作和生图额度更新
- 当前首页更新提示由 `frontend/src/app/page.tsx` 读取三语 i18n 的 `updates_hint_latest`，所以实际文案更新落在：
  - `frontend/src/lib/i18n-zh.ts`
  - `frontend/src/lib/i18n-en.ts`
  - `frontend/src/lib/i18n-ja.ts`

### README 同步

- `README.md` 和 `README.zh-CN.md` 功能列表新增 AI Create、复拍参考、生成历史与 AI 生图额度
- 文档区的 Changelog 链接更新到本次 changelog
- 快速开始说明补充 OpenAI 兼容生图 API、Lemon Squeezy 和 AI 生图相关配置

### 影响文件

#### 后端

- `backend/.env.example`
- `backend/app/api/router.py`
- `backend/app/api/routers/billing.py`
- `backend/app/api/routers/generations.py`
- `backend/app/core/config.py`
- `backend/app/db/bootstrap.py`
- `backend/app/db/models.py`
- `backend/app/main.py`
- `backend/app/schemas.py`
- `backend/app/services/image_generation.py`
- `backend/app/services/image_generation_pricing.py`
- `backend/app/services/image_generation_prompt.py`
- `backend/app/services/image_generation_task_processor.py`
- `backend/app/services/lemonsqueezy.py`
- `backend/app/services/lemonsqueezy_webhooks.py`
- `backend/app/services/product_analytics.py`
- `backend/app/services/worker.py`
- `create_schema.sql`

#### 前端

- `frontend/next.config.js`
- `frontend/src/app/generate/page.tsx`
- `frontend/src/app/generation-tasks/[taskId]/page.tsx`
- `frontend/src/app/generations/[generationId]/page.tsx`
- `frontend/src/app/account/generations/page.tsx`
- `frontend/src/app/account/usage/page.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/app/tasks/[taskId]/page.tsx`
- `frontend/src/app/workspace/page.tsx`
- `frontend/src/components/home/HomeCheckoutButton.tsx`
- `frontend/src/components/home/HomeImageCreditRedeem.tsx`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/MarketingHeader.tsx`
- `frontend/src/components/marketing/ProPromoCard.tsx`
- `frontend/src/features/generations/generation-config.ts`
- `frontend/src/features/generations/generation-contracts.test.ts`
- `frontend/src/features/reviews/components/ReviewReferenceGenerationPanel.tsx`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/external-checkout-window.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/i18n.tsx`
- `frontend/src/lib/llms.ts`
- `frontend/src/lib/pro-checkout.ts`
- `frontend/src/lib/product-analytics.ts`
- `frontend/src/lib/types.ts`
- `frontend/src/lib/updates-data.ts`

#### 测试与文档

- `backend/tests/test_api_surface_regressions.py`
- `backend/tests/test_billing_portal_selection.py`
- `backend/tests/test_image_generation_pricing.py`
- `backend/tests/test_image_generation_prompt.py`
- `backend/tests/test_image_generation_routes.py`
- `backend/tests/test_image_generation_service.py`
- `backend/tests/test_image_generation_task_processor.py`
- `backend/tests/test_lemonsqueezy_credit_pack_webhooks.py`
- `backend/tests/test_product_analytics_service.py`
- `backend/tests/test_settings_defaults.py`
- `docs/changelog/CHANGELOG.md#2026-04-25-ai-image-generation-and-credits`
- `README.md`
- `README.zh-CN.md`

### 验证

- `.\.venv\Scripts\python.exe -m unittest discover -s backend/tests -p "test_image_generation_*.py"`
- `.\.venv\Scripts\python.exe -m unittest backend.tests.test_lemonsqueezy_credit_pack_webhooks backend.tests.test_billing_portal_selection backend.tests.test_settings_defaults backend.tests.test_product_analytics_service backend.tests.test_api_surface_regressions`
- `cd frontend && node --test src/features/generations/generation-contracts.test.ts`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`

---

<a id="2026-04-24-stage-d-content-conversion"></a>

## 2026-04-24 - stage d content conversion

日期：2026-04-24

### 概览

这次更新围绕“内容阅读和公开长廊如何回到评图工作台”展开：Blog、Gallery 和首页新增更明确的工作台入口，并补齐内容来源转化事件与周报口径，方便后续判断哪些内容真正带来了上传和首评完成。

- Blog 文章底部会按文章题材生成同类点评和上传入口
- Gallery 卡片新增同题材练习和“用这套标准点评我的照片”入口
- 首页新增按用户意图分流的入口，区分新用户、回访用户和内容读者
- 前后端新增 `content_workspace_clicked` 事件，串起内容入口点击、工作台进入、上传和首评完成
- 后端新增内容来源转化周报导出脚本，并让 API 审计日志写入不再阻塞主请求

### 内容入口回流

- `frontend/src/lib/content-conversion.ts` 统一维护 Blog、Gallery 和首页入口文案、归因参数与 `/workspace` 跳转链接
- Blog 详情页底部 CTA 从固定“下一步”改为按文章 slug 匹配题材，例如构图、光线、街拍和色彩判断
- Blog CTA 会携带 `source=blog`、`entrypoint`、`content_slug` 和 `image_type`，并上报 `content_workspace_clicked`
- Gallery 卡片会根据作品题材生成练习入口，并把 `gallery_review_id`、`image_type` 和点击入口写入归因参数
- Gallery 空状态 CTA 也接入同一套 `gallery_practice` 入口，避免空列表场景丢失来源
- 首页新增三类入口：首次上传、继续历史、从内容方法进入工作台

### 内容来源转化统计

- 产品分析事件类型新增 `content_workspace_clicked`
- 后端事件目录将该事件标为 Stage D，并在来源拆解中新增工作台点击数、上传数、点击率和上传转化率
- 新增 `content_conversion_weekly` 快照，分别计算 Blog 和 Gallery 的浏览访客、工作台点击、工作台进入、上传、发起点评和查看结果
- Blog 周报口径额外输出文章到工作台点击率、文章来源首评完成率
- Gallery 周报口径额外输出长廊到工作台点击率、长廊到上传转化率
- `backend/scripts/export_content_conversion_weekly_report.py` 可导出内容来源转化周报，数据库不可用时会生成零基线回退报告并记录原因

### 请求审计稳定性

- `/healthz`、`/docs`、`/openapi.json`、`/redoc` 不再写入 API 审计日志，减少高频非业务端点噪音
- 审计日志持久化改为 `asyncio.to_thread` 后台执行，避免同步数据库写入阻塞 FastAPI 事件循环
- 审计写入失败仍会 rollback 并记录日志，不影响原请求响应

### 首页更新记录同步

- `/updates` 最新一条记录同步为本次“内容来源转化与工作台入口”更新
- 首页底部“更新记录”提示文案同步指向本次 Blog、Gallery 和首页入口转化更新

### 影响文件

#### 后端

- `backend/app/main.py`
- `backend/app/services/product_analytics.py`
- `backend/scripts/export_content_conversion_weekly_report.py`
- `backend/tests/test_product_analytics_service.py`

#### 前端

- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/components/gallery/GalleryCard.tsx`
- `frontend/src/lib/content-conversion.ts`
- `frontend/src/lib/product-analytics.ts`
- `frontend/src/lib/updates-data.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/test/content-conversion.test.ts`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-04-24-stage-d-content-conversion`

### 验证

- `.\.venv\Scripts\python.exe -m unittest backend.tests.test_product_analytics_service`
- `cd frontend && node --test test/content-conversion.test.ts`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`
- `cd frontend && npm run lint`

---

<a id="2026-04-22-pro-conversion-and-faq-schema"></a>

## 2026-04-22 - pro conversion and faq schema

日期：2026-04-22

### 概览

这次更新把 Pro 从“更深度点评”重新包装成“下一轮拍摄指导、完整复盘和进步追踪”的成长工具，同时修复了 `/zh`、`/en`、`/ja` 首页重复输出 `FAQPage` 结构化数据的问题。用户现在会在结果页、历史页和 Usage 页面看到更清楚的升级理由，Google Search Console 也不会再因为 locale 首页重复 FAQPage 字段而报错。

- 首页套餐与 FAQ 文案改为突出 Free / Pro 边界：Free 做快速诊断，Pro 指导下一次拍摄
- 结果页 Pro 触发位统一由策略字典生成，覆盖游客保存、配额触底、深度建议和复拍对比
- 历史页在趋势视图后新增“想看趋势时升级 Pro”的转化入口
- Usage / Billing 页面强化为 Pro 升级决策页，展示付费前后的体验差异
- locale 首页复用首页 UI 时不再重复输出 FAQPage JSON-LD，由 locale layout 保留唯一一份结构化数据
- 新增 Pro 转化策略测试和首页结构化数据 scope 测试

### Pro 价值表达重做

- `frontend/src/lib/pro-conversion.ts` 新增三语 Pro 转化策略字典，统一维护 Free / Pro 边界、升级触发位和 Usage 决策页文案
- `frontend/src/components/marketing/ProPromoCard.tsx` 改用策略字典中的 Pro features 和场景文案，不再把 Pro 主要表达成“更深入分析”
- 首页三语套餐、功能和 FAQ 文案同步改为“快速诊断 -> 下一次拍摄指导 -> 完整复盘 -> 进步追踪”的表达
- `frontend/test/pro-conversion.test.ts` 锁定 Free / Pro 边界、升级触发位和 Usage 决策页文案，避免后续退回“只卖模型深度”的旧表达

### 转化路径补强

- `frontend/src/app/reviews/[reviewId]/page.tsx` 删除内联多语言 Pro 促销分支，改为按触发场景读取统一策略
- 结果页会根据用户身份、低额度、低分或复拍场景展示不同升级理由
- `frontend/src/app/account/reviews/page.tsx` 在已有成长趋势视图后，为非 Pro 用户增加历史趋势相关的 Pro 转化卡
- `frontend/src/app/account/usage/page.tsx` 新增 `UsageDecisionPanel`，把账户页从“看额度”推进到“理解是否该升级”的决策页面

### FAQPage 结构化数据去重

- `frontend/src/app/page.tsx` 拆出 `HomePageContent`，保留根首页默认行为
- `frontend/src/app/[locale]/page.tsx` 复用 `HomePageContent structuredDataScope="locale"`，避免 locale 页面再输出第二份 FAQPage JSON-LD
- `frontend/src/lib/home-structured-data.ts` 集中管理首页结构化数据 scope
- `frontend/test/home-structured-data.test.ts` 覆盖 root 首页保留 FAQPage、locale 首页抑制嵌套 FAQPage 的行为
- 构建产物检查确认 `zh.html`、`en.html`、`ja.html` 中 `FAQPage` 均只出现 1 次

### 首页更新记录同步

- 新增 `/updates` 记录到 `frontend/src/lib/updates-data.ts`
- 首页底部“更新记录”入口仍由 `frontend/src/app/page.tsx` 渲染
- 本次首页 hint 同步实际落在：
  - `frontend/src/lib/i18n-zh.ts`
  - `frontend/src/lib/i18n-en.ts`
  - `frontend/src/lib/i18n-ja.ts`

### 影响文件

#### 前端

- `frontend/src/app/[locale]/page.tsx`
- `frontend/src/app/account/reviews/page.tsx`
- `frontend/src/app/account/usage/page.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/components/marketing/ProPromoCard.tsx`
- `frontend/src/lib/home-structured-data.ts`
- `frontend/src/lib/pro-conversion.ts`
- `frontend/src/lib/updates-data.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`

#### 测试与文档

- `frontend/test/home-structured-data.test.ts`
- `frontend/test/pro-conversion.test.ts`
- `docs/changelog/CHANGELOG.md#2026-04-22-pro-conversion-and-faq-schema`

### 验证

- `cd frontend && node --test test/home-structured-data.test.ts test/pro-conversion.test.ts test/review-growth.test.ts test/replay-intent-copy.test.ts test/header-auth-visibility.test.ts`
- `cd frontend && npm run lint`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`
- 构建后检查 `.next/server/app/zh.html`、`.next/server/app/en.html`、`.next/server/app/ja.html` 的 `FAQPage` 计数均为 1

---

<a id="2026-04-20-review-growth-loop-and-replay-guidance"></a>

## 2026-04-20 - review growth loop and replay guidance

日期：2026-04-20

### 概览

这次更新把“看完点评以后下一步该怎么拍”做得更直接了。Flash 建议现在更像可执行的下一轮拍摄指令，历史页会把最近 3 次点评串成连续进步视图，详情页也把“同图复评”和“换新照片重拍”拆成了更清楚的两条路径。

- Flash 模式的建议现在要求每条只聚焦一个具体调整，并用 Observation / Reason / Action 标签输出，便于直接压成下一轮拍摄清单
- 评图历史新增 Growth Loop 区块，对比最近 3 次和之前 3 次的平均分走势，并标出反复掉分的维度
- 评图详情新增下一轮决策卡片和 3 条 checklist，让用户更快判断该继续验证修正还是直接重拍
- 工作台复评横幅与 Header 登录态显示都做了文案和稳定性收口，避免误导性的入口与 hydration 闪烁
- 新增后端 prompt、成长快照、复评文案与 Header 可见性测试，保证这轮行为可回归

### 后端点评输出收口

- `backend/app/services/ai.py` 为 Flash 建议补充了“每条只写一个调整目标”“动作优先”“按 locale 使用显式标签示例”的 prompt 约束
- 这样前端可以更稳定地把建议抽成下一轮拍摄清单，而不是再从一大段混合建议里硬拆动作
- `backend/tests/test_ai_prompt.py` 新增英文与日文标签、Flash 单目标建议约束的回归测试

### 前端成长闭环

- `frontend/src/app/account/reviews/page.tsx` 新增 Growth Loop 面板，对比最近 3 次与上一轮 3 次的平均分，并显示上升、下降或平台期趋势
- 同一区块会汇总反复低于 7 分的维度，并给出最近 3 次点评的快捷回跳入口
- `frontend/src/lib/review-growth.ts` 负责把结构化建议压成 checklist，同时生成历史趋势和薄弱维度快照
- `frontend/src/app/reviews/[reviewId]/page.tsx` 新增 `ReviewGrowthLoopPanel`，把“同图复评”和“换新照片重拍”拆成两条路径
- 详情页会从建议文本里抽出 3 条下一轮清单，优先展示动作、观察和原因
- `frontend/src/features/workspace/components/ReplayBanner.tsx` 与 `frontend/src/lib/replay-intent-copy.ts` 收紧复评文案，明确只有已经改过同一张图时，再复评才真正有意义

### 导航与回归保护

- `frontend/src/components/layout/Header.tsx` 改成在 hydration 完成后再显示登录态专属导航，避免首屏先闪出错误的登录壳
- `frontend/src/features/reviews/components/ReviewActionBar.tsx` 去掉和新 Growth Loop 面板重复的按钮，减少详情页操作分散
- `frontend/test/review-growth.test.ts`、`frontend/test/replay-intent-copy.test.ts`、`frontend/test/header-auth-visibility.test.ts` 补齐新文案和新逻辑回归
- `frontend/tsconfig.typecheck.json` 允许测试文件使用带 `.ts` 扩展名的导入，保证 `npm run typecheck` 能覆盖这些 node:test 文件

### 首页更新记录同步

- 新增 `/updates` 记录到 `frontend/src/lib/updates-data.ts`
- 首页底部“更新记录”入口仍由 `frontend/src/app/page.tsx` 使用 `updates_hint_latest` 渲染
- 因为提示文案来自翻译字典，本次同步实际落在：
  - `frontend/src/lib/i18n-zh.ts`
  - `frontend/src/lib/i18n-en.ts`
  - `frontend/src/lib/i18n-ja.ts`

### 影响文件

#### 后端

- `backend/app/services/ai.py`

#### 前端

- `frontend/src/app/account/reviews/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/header-auth-visibility.ts`
- `frontend/src/features/reviews/components/ReviewActionBar.tsx`
- `frontend/src/features/reviews/components/ReviewGrowthLoopPanel.tsx`
- `frontend/src/features/workspace/components/ReplayBanner.tsx`
- `frontend/src/lib/replay-intent-copy.ts`
- `frontend/src/lib/review-growth.ts`
- `frontend/src/lib/updates-data.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/tsconfig.typecheck.json`

#### 测试与文档

- `backend/tests/test_ai_prompt.py`
- `frontend/test/header-auth-visibility.test.ts`
- `frontend/test/replay-intent-copy.test.ts`
- `frontend/test/review-growth.test.ts`
- `docs/changelog/CHANGELOG.md#2026-04-20-review-growth-loop-and-replay-guidance`

### 验证

- `.\.venv\Scripts\python.exe -m unittest backend.tests.test_ai_prompt`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && node --test --experimental-strip-types test/review-growth.test.ts test/replay-intent-copy.test.ts test/header-auth-visibility.test.ts`
- `cd frontend && npm run build`

---

<a id="2026-04-19-backend-frontend-module-split"></a>

## 2026-04-19 - backend frontend module split

日期：2026-04-19

### 概览

本次更新是一次纯工程重构，无用户可见功能变化。目标是把积累过大的几个核心文件拆分成职责单一的子模块，降低后续维护和阅读的心智负担。

- 后端废弃了 3000 余行的 `routes.py` 单体文件，各领域路由已完整迁移至 `api/routers/` 下的域文件
- `reviews.py`（980 行）拆分为 4 个子模块：创建、操作、查询、通用支持
- `auth.py` 和 `gallery.py` 各自提取出 `_support` 辅助文件
- 前端评图详情页从 390 行瘦身至 93 行，UI 组件和业务 Hook 迁入 `features/reviews/`
- `useUploadFlow.ts` 的工具函数移入专用的 `uploadFlowSupport.ts`
- 后端应用标题从 `AiPingTu Backend` 更正为 `PicSpeak Backend`

### 后端路由拆分

#### routes.py 清理

- `backend/app/api/routes.py`（3029 行）已被删除
- 各域路由早已迁移至 `api/routers/` 下各自的文件，此次删除清除了遗留冗余

#### reviews 拆分

原始 `reviews.py`（980 行）按职责拆为：

| 文件 | 职责 |
|---|---|
| `review_create.py` | 评图创建（同步/异步）及任务状态查询 |
| `review_actions.py` | 评图操作：删除、分享、导出、元数据更新 |
| `review_queries.py` | 评图列表、历史、单条查询及公开评图查询 |
| `review_support.py` | 跨模块共用的常量、校验函数、构建函数 |

`reviews.py` 现在仅作为聚合入口，从上述 4 个子模块再导出。

#### auth 和 gallery 拆分

- `auth_support.py`：OAuth 流程函数、Clerk webhook 处理、用户序列化等辅助逻辑从 `auth.py` 中提取
- `gallery_support.py`：长廊相关的辅助函数从 `gallery.py` 中提取

#### 其他

- `backend/app/main.py`：FastAPI 应用标题从 `AiPingTu Backend` 更正为 `PicSpeak Backend`
- 新增脚本 `ensure_runtime_schema.py`（运行时 schema 校验）和 `verify_product_analytics_write.py`（产品分析写入验证）
- 所有测试文件的导入路径已同步更新至新模块结构

### 前端组件与 Hook 拆分

#### reviews/[reviewId]/page.tsx

页面文件从 ~390 行精简至 ~93 行，逻辑分散到新建的 `features/reviews/` 下：

**Hooks：**

| 文件 | 职责 |
|---|---|
| `useReviewDetail.ts` | 评图数据加载与状态管理 |
| `useReviewPhoto.ts` | 照片预览 URL 获取与缓存 |
| `useReviewActions.ts` | 分享、导出、收藏、长廊等操作 |
| `useReviewUsage.ts` | 用量配额查询 |
| `reviewActionSupport.ts` | 操作函数的共用辅助 |

**Components：**

| 文件 | 职责 |
|---|---|
| `CritiqueSection.tsx` | 单条批评维度卡片（含复制、展开、反馈） |
| `ReviewScorePanel.tsx` | 评分面板（雷达图 + 分项列表） |
| `ReviewActionBar.tsx` | 顶部操作栏（分享、导出、收藏等按钮） |
| `ReviewGalleryPanel.tsx` | 长廊操作面板 |
| `GalleryConfirmDialog.tsx` | 长廊提交确认弹窗 |
| `ImageZoomOverlay.tsx` | 照片放大覆盖层 |

#### useUploadFlow.ts

- `extractClientMeta`、`cachePhoto`、`getCachedPhoto`、`collectUploadMetrics` 等工具函数迁入 `uploadFlowSupport.ts`
- `useUploadFlow.ts` 保留上传流程主逻辑，工具细节不再内联

#### workspace 组件（小幅调整）

`ImageTypePicker`、`ModePicker`、`QuotaBanner`、`QuotaModal`、`ReplayBanner` 各自有小幅 import 路径更新，行为无变化。

### 首页更新记录同步

- `frontend/src/lib/updates-data.ts`：新增本次重构条目（三语言）
- `frontend/src/lib/i18n-zh.ts` / `i18n-en.ts` / `i18n-ja.ts`：更新 `updates_hint_latest` 指向本次更新

### 影响文件

#### 后端

- `backend/app/api/routes.py`（已删除）
- `backend/app/api/routers/reviews.py`（精简为聚合入口）
- `backend/app/api/routers/review_create.py`（新增）
- `backend/app/api/routers/review_actions.py`（新增）
- `backend/app/api/routers/review_queries.py`（新增）
- `backend/app/api/routers/review_support.py`（新增）
- `backend/app/api/routers/auth.py`（精简）
- `backend/app/api/routers/auth_support.py`（新增）
- `backend/app/api/routers/gallery.py`（精简）
- `backend/app/api/routers/gallery_support.py`（新增）
- `backend/app/main.py`（标题更正）
- `backend/scripts/ensure_runtime_schema.py`（新增）
- `backend/scripts/verify_product_analytics_write.py`（新增）
- `backend/tests/test_ensure_runtime_schema_script.py`（新增）
- `backend/tests/test_verify_product_analytics_write_script.py`（新增）
- `backend/tests/test_*.py`（多个文件的 import 路径更新）

#### 前端

- `frontend/src/app/reviews/[reviewId]/page.tsx`（精简）
- `frontend/src/features/reviews/hooks/useReviewDetail.ts`（新增）
- `frontend/src/features/reviews/hooks/useReviewPhoto.ts`（新增）
- `frontend/src/features/reviews/hooks/useReviewActions.ts`（新增）
- `frontend/src/features/reviews/hooks/useReviewUsage.ts`（新增）
- `frontend/src/features/reviews/hooks/reviewActionSupport.ts`（新增）
- `frontend/src/features/reviews/components/CritiqueSection.tsx`（新增）
- `frontend/src/features/reviews/components/ReviewScorePanel.tsx`（新增）
- `frontend/src/features/reviews/components/ReviewActionBar.tsx`（新增）
- `frontend/src/features/reviews/components/ReviewGalleryPanel.tsx`（新增）
- `frontend/src/features/reviews/components/GalleryConfirmDialog.tsx`（新增）
- `frontend/src/features/reviews/components/ImageZoomOverlay.tsx`（新增）
- `frontend/src/features/workspace/hooks/useUploadFlow.ts`（精简）
- `frontend/src/features/workspace/hooks/uploadFlowSupport.ts`（新增）
- `frontend/src/features/workspace/components/ImageTypePicker.tsx`（小幅调整）
- `frontend/src/features/workspace/components/ModePicker.tsx`（小幅调整）
- `frontend/src/features/workspace/components/QuotaBanner.tsx`（小幅调整）
- `frontend/src/features/workspace/components/QuotaModal.tsx`（小幅调整）
- `frontend/src/features/workspace/components/ReplayBanner.tsx`（小幅调整）
- `frontend/src/lib/updates-data.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-04-19-backend-frontend-module-split`（本文件）
- `docs/api/后端接口文档_v1.md`（小幅更新）
- `docs/architecture/系统架构.md`（小幅更新）
- `CLAUDE.md`（项目结构描述同步）

### 验证

```bash
# 后端测试
cd backend
& "E:\Project Code\PicSpeak\.venv\Scripts\python.exe" -m unittest discover -s tests -p "test_*.py"

# 前端类型检查
cd frontend
npm run typecheck

# 前端构建
npm run build
```

---

<a id="2026-04-19-auth-hardening-and-request-stability"></a>

## 2026-04-19 - auth hardening and request stability

日期：2026-04-19

### 概览

这次更新集中收口了认证链路、任务重试与前端请求稳定性，目标是让游客登录、配额检查、异步任务状态和跨域请求在异常场景下更可控，也避免把内部错误细节直接暴露给用户。

- 后端收紧了 CORS 方法与请求头白名单，并补回前端真实使用的 `X-Device-Id`
- guest cookie 的 SameSite 策略改成按环境显式配置，避免跨域策略和 Secure 组合不一致
- Clerk webhook 的重复事件与鉴权失败现在返回不同状态码，不再把真实失败误报成成功
- 激活码兑换接口新增按用户限速，异步评图的配额检查前移到 AI 调用之前
- 前端请求层补上 AbortController 取消链路，任务页与详情页的轮询/加载中断后不再继续落状态

### 认证与接口安全

- `backend/app/main.py` 不再对 CORS 使用 `*`，而是显式限制为 `GET/POST/PUT/PATCH/DELETE/OPTIONS`，并只开放站点真实依赖的请求头
- `backend/app/api/deps.py` 和 `backend/app/core/config.py` 把 guest token cookie 的 SameSite 策略改成配置驱动：
  - 开发环境固定回落到 `lax`
  - 非开发环境允许 `none`，但会自动要求 `secure`
- `backend/app/api/routers/auth.py` 修正了 Clerk webhook 的错误响应：
  - `409` 冲突视为幂等重复事件，返回 200
  - `401/403` 处理失败改为返回 400，避免被上游当成成功吞掉
- `backend/app/api/routers/billing.py` 和 `backend/app/services/guard.py` 为激活码兑换增加用户级限速，阻断高频猜码

### 任务稳定性与错误边界

- `backend/app/services/clerk_auth.py` 为 JWKS 缓存刷新加锁，避免并发请求同时击穿 Clerk 上游
- `backend/app/services/review_task_processor.py` 调整了评图任务的失败语义：
  - 领取任务时就消耗一次 attempt，避免边界条件下的无限重试
  - AI 与 worker 失败消息对外统一做脱敏，用户侧只看到可恢复的通用提示
  - 配额检查前移到 `run_ai_review()` 之前，避免无额度时仍触发模型调用
- `backend/app/api/routers/tasks.py` 和 `backend/app/api/routers/realtime.py` 统一输出脱敏后的任务错误与事件消息
- `backend/app/api/routers/review_create.py` 的同步评图失败也不再直接返回上游异常原文
- `backend/app/services/ai.py` 删除了 `run_ai_review()` 返回后的整段不可达旧实现，减少维护噪音

### 前端请求稳定性

- `frontend/src/lib/api.ts` 为通用请求层补上 `AbortSignal` 透传与 `AbortError` 识别
- GET 请求不再默认附带 `Content-Type`，减少不必要的预检请求
- `frontend/src/features/workspace/hooks/useWorkspaceUsage.ts`
- `frontend/src/features/workspace/hooks/useReplayContext.ts`
- `frontend/src/features/reviews/hooks/useReviewDetail.ts`
- `frontend/src/features/reviews/hooks/useReviewUsage.ts`
- `frontend/src/app/tasks/[taskId]/page.tsx`

上面这些调用点现在都能在组件卸载或轮询切换时正确取消请求，避免：

- 已离开页面后继续覆盖状态
- 任务页并发轮询叠加
- 被取消的请求继续打印误导性错误

### 首页更新记录同步

- 新增 `/updates` 记录数据到 `frontend/src/lib/updates-data.ts`
- 首页底部“更新记录”入口仍由 `frontend/src/app/page.tsx` 使用 `updates_hint_latest` 渲染
- 因为当前首页提示来自翻译字典而不是页面内硬编码常量，所以本次同步落在：
  - `frontend/src/lib/i18n-zh.ts`
  - `frontend/src/lib/i18n-en.ts`
  - `frontend/src/lib/i18n-ja.ts`

### 影响文件

#### 后端

- `backend/.env.example`
- `backend/app/main.py`
- `backend/app/core/config.py`
- `backend/app/api/deps.py`
- `backend/app/api/routers/auth.py`
- `backend/app/api/routers/auth_support.py`
- `backend/app/api/routers/billing.py`
- `backend/app/api/routers/tasks.py`
- `backend/app/api/routers/realtime.py`
- `backend/app/api/routers/review_create.py`
- `backend/app/services/clerk_auth.py`
- `backend/app/services/guard.py`
- `backend/app/services/review_task_processor.py`
- `backend/app/services/ai.py`

#### 前端

- `frontend/src/lib/api.ts`
- `frontend/src/lib/types.ts`
- `frontend/src/features/workspace/hooks/useWorkspaceUsage.ts`
- `frontend/src/features/workspace/hooks/useReplayContext.ts`
- `frontend/src/features/reviews/hooks/useReviewDetail.ts`
- `frontend/src/features/reviews/hooks/useReviewUsage.ts`
- `frontend/src/app/tasks/[taskId]/page.tsx`
- `frontend/src/lib/updates-data.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`

#### 测试与文档

- `backend/tests/test_clerk_auth.py`
- `backend/tests/test_review_task_processor.py`
- `backend/tests/test_auth_transaction_helpers.py`
- `backend/tests/test_api_surface_regressions.py`
- `docs/changelog/CHANGELOG.md#2026-04-19-auth-hardening-and-request-stability`

### 验证

- `.\.venv\Scripts\python.exe -m unittest discover -s backend\tests -q`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build`

---

<a id="2026-04-13-blog-view-counts"></a>

## 2026-04-13 - blog view counts

日期：2026-04-13

### 概览

这次更新给博客文章加上了公开浏览次数，并把计数贯通到数据库、后端接口和前端页面。用户现在在博客列表页和文章详情页都能直接看到每篇文章被浏览了多少次，进入文章详情页时会自动记一次浏览。

- 博客详情页新增浏览计数写入，打开文章会自动增加一次浏览数
- 博客列表页和文章详情页都开始展示文章浏览次数
- 后端新增独立的 `blog_post_views` 计数表与公开接口，按文章 `slug` 维护浏览量
- 前端增加 5 秒去抖，避免极短时间内重复进入同一篇文章时连续累加

### 博客浏览统计

- 新增 `blog_post_views` 表，字段包括 `slug`、`view_count`、`created_at`、`updated_at`
- 后端新增 `GET /api/v1/blog/views`，支持按多个 `slug` 批量读取浏览数
- 后端新增 `POST /api/v1/blog/{slug}/views`，用于文章详情页进入时递增浏览数
- `slug` 在后端会统一转成小写并做格式校验，避免异常值进入计数表

### 前端展示

- 博客列表页卡片和精选文章区域新增浏览次数显示
- 博客详情页标题区新增浏览次数显示
- 相关文章卡片也会同步展示各自的浏览次数
- 前端通过 `sessionStorage` 做 5 秒节流，保证“点进去一次记一次”的同时，避免短时间重复触发造成异常放大

### 首页更新记录同步

- `/updates` 页面已新增本次更新条目，并放在三种语言列表的最前面
- 首页底部“更新记录”入口的最新提示文案已同步到本次“博客浏览次数”更新主题
- 当前首页实现通过 i18n 文案控制提示内容，因此本次同步点落在 `i18n-en.ts`、`i18n-zh.ts` 和 `i18n-ja.ts`

### 影响文件

#### 后端

- `backend/app/api/routes.py`
- `backend/app/db/bootstrap.py`
- `backend/app/db/models.py`
- `backend/app/schemas.py`
- `backend/tests/test_blog_post_views.py`
- `create_schema.sql`

#### 前端

- `frontend/src/app/[locale]/blog/BlogIndexClient.tsx`
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/types.ts`
- `frontend/src/lib/blog-view-stats.ts`
- `frontend/src/lib/updates-data.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-ja.ts`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-04-13-blog-view-counts`

### 验证

- `.\.venv\Scripts\python.exe -m pytest backend/tests/test_blog_post_views.py backend/tests/test_public_gallery_route.py`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run lint`
- `cd frontend && npm run build`

---

<a id="2026-04-12-llms-seo-schema"></a>

## 2026-04-12 - llms seo schema

日期：2026-04-12

### 概览

本次更新重点强化 AI 搜索可见性：新增 llms.txt 标准文件帮助 AI 系统理解网站结构与内容，补齐 Person 和 SoftwareSourceCode 等 Schema.org 结构化数据，并为更新记录页面增加多语言路由。同时优化了导航栏布局和移动端体验。

- 新增 `/llms.txt` 和 `/.well-known/llms.txt` 路由，遵循 AI 搜索引擎标准
- 补齐 Person、SoftwareSourceCode 等 Schema.org 结构化数据
- 新增 `/[locale]/updates` 多语言更新记录路由
- 优化 Header 导航布局，增加移动端首页入口
- 简化路由判断逻辑，移除条件性 Provider 注入
- 更新示例图片 alt 文案，提升无障碍访问质量
- `.gitignore` 新增 GEO 审核报告忽略规则

### llms.txt 实现

- 新增 `frontend/public/llms.txt` 静态文件，包含产品定位、功能、定价、关键 URL、博客主题等结构化信息
- 新增 `frontend/src/lib/llms.ts`，提供 `getLlmsText()` 函数动态生成内容
- 新增 `frontend/src/app/llms.txt/route.ts` 和 `frontend/src/app/.well-known/llms.txt/route.ts`，提供两个标准访问路径
- 响应头包含 `text/plain; charset=utf-8` 和 1 小时缓存策略
- 新增 `siteConfig.repositoryUrl`、`siteConfig.social`、`siteConfig.author` 配置项，供 Schema 和 llms.txt 共用

### Schema.org 结构化数据增强

#### 首页
- 新增 Person schema（`@id`、name、alternateName、jobTitle、description、email、sameAs）
- 新增 SoftwareSourceCode schema（codeRepository、programmingLanguage、runtimePlatform、author、publisher）
- SoftwareApplication 增加 `sameAs`（X、GitHub）、`isAccessibleForFree`、`creator` 字段

#### 博客索引页
- Blog schema 增加 `author`（@id 引用）、`publisher` 字段
- 新增 Person schema，与首页共用 author 信息

#### 博客文章页
- BlogPosting schema 增加 `inLanguage`、`url`、`isPartOf`（引用 Blog）、`author`（@id 引用）
- 新增 Person schema

#### 布局组件
- SoftwareApplication schema 增加 `sameAs`、`isAccessibleForFree`、`creator` 字段

### 多语言更新记录页面

- 新增 `frontend/src/app/[locale]/updates/page.tsx`，提供 `/zh/updates`、`/en/updates`、`/ja/updates` 路由
- 提取 `frontend/src/components/marketing/UpdatesPageContent.tsx` 共享组件，接收 `homeHref` 参数
- 原 `/updates` 页面改为调用共享组件，传入 `homeHref="/"`
- 更新记录页面新增三语 metadata（title、description、OpenGraph、alternates）
- `sitemap.ts` 新增各 locale 的 `/updates` 条目，带完整 hreflang alternates
- 原 `/updates` 条目的 alternates 修正为指向正确的 locale 路径

### Header 导航优化

- Logo 旁新增移动端首页链接（仅移动端显示）
- 快捷菜单（QuickLinksMenu）重构：
  - 非访客用户的"历史记录"移至快捷菜单
  - 移动端底部导航新增博客入口（BookOpen 图标）
  - 移动端"使用量"入口改为始终显示
- 桌面端导航简化：使用量链接不再受 plan 条件约束
- 博客链接统一使用 `/${locale}/blog` 格式，确保语言前缀正确

### 路由判断简化

- `route-shell.ts` 重构为通用路径匹配：
  - 使用正则 `/(zh|en|ja)` 提取并移除 locale 前缀
  - 路径标准化后再判断是否为 marketing 路由
- `AppProviders.tsx` 移除条件性 Provider 注入，统一使用完整 Provider 栈
- 修复 marketing 路由子页面（如 `/zh/blog/article`）的高亮判断

### 内容更新

- 首页示例图片 alt 文案更新，从"蓝天下的秋日银杏树"改为详细描述金色时刻逆光银杏树冠的光影特征与色温对比
- 三语（中/英/日）同步更新，提升无障碍访问质量和 SEO 相关性

### 首页更新记录同步

首页 `page.tsx` 底部更新记录入口链接从 `/updates` 改为 `/${locale}/updates`，与新增的多语言路由保持一致。

### 影响文件

#### 前端

- `frontend/src/app/page.tsx`
- `frontend/src/app/sitemap.ts`
- `frontend/src/app/updates/layout.tsx`
- `frontend/src/app/updates/page.tsx`
- `frontend/src/app/[locale]/layout.tsx`
- `frontend/src/app/[locale]/blog/BlogIndexClient.tsx`
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx`
- `frontend/src/app/[locale]/updates/page.tsx` (新增)
- `frontend/src/app/llms.txt/route.ts` (新增)
- `frontend/src/app/.well-known/llms.txt/route.ts` (新增)
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/marketing/UpdatesPageContent.tsx` (新增)
- `frontend/src/components/providers/AppProviders.tsx`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/llms.ts` (新增)
- `frontend/src/lib/route-shell.ts`
- `frontend/src/lib/site.ts`
- `frontend/public/llms.txt` (新增)

#### 文档/配置

- `.gitignore`
- `docs/changelog/CHANGELOG.md#2026-04-12-llms-seo-schema` (本文)

### 验证

- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`

---

<a id="2026-04-11-blog-gallery-sort-theme"></a>

## 2026-04-11 - blog gallery sort theme

日期：2026-04-11

### 概览

本次更新包含三块主要改动：新增多语言博客模块、画廊排序功能和深色主题色值校准。博客模块为产品首次引入内容营销入口，画廊排序让用户可以自由选择浏览方式，主题色调整让深色模式更温暖耐看。

- 新增 `/[locale]/blog` 博客模块，含 6 篇三语（中/英/日）SEO 文章
- 画廊新增排序选项：推荐、最新、最高分、最多赞
- 深色主题色值从中性灰调整为暖褐色调，多处硬编码 `rgba()` 改用 CSS 变量
- 后端代理 URL 构造适配反向代理场景（`X-Forwarded-*` 头）
- 画廊卡片图片加载增加 fallback 链路，提升可靠性

### 博客模块

- 新增 `frontend/src/lib/blog-data.ts`，包含 6 篇文章的三语完整内容：AI 日常练习、构图检查、反馈转清单、光线错误、色彩原则、街头摄影工作流
- 新增 `frontend/src/app/[locale]/blog/` 路由组件：`page.tsx`（索引页 SSR Metadata）、`BlogIndexClient.tsx`（客户端列表）、`[slug]/page.tsx`（文章详情 SSR Metadata）、`[slug]/BlogPostClient.tsx`（客户端详情）
- Header、MarketingHeader、Footer 均新增 Blog 导航入口，根据当前 locale 生成正确的链接
- 首页底部新增博客入口（带 `BookOpenText` 图标），与现有 Updates 入口并列
- `sitemap.ts` 扩展：为每个 locale 生成博客索引条目和每篇文章条目，包含 `alternates` hreflang
- `route-shell.ts` 将 `/blog` 加入 marketing 路由白名单，无需登录即可访问
- Header 语言切换器增加 locale 路由感知：在 `/zh/blog` 等 locale 前缀路由上切换语言时，会导航到对应 locale 的等效路径

### 画廊排序

- 后端 `list_public_gallery` 新增 `sort` 查询参数，支持 `default`（综合热度）、`latest`（发布时间）、`score`（最终评分）、`likes`（点赞数）
- 排序逻辑统一复用已有的三段式游标分页机制，`primary_expr` 替代原先写死的 `rank_score`
- 前端 `GalleryFilters` 组件新增排序按钮组（Zap/Clock/Star/Heart 图标），当前选中项高亮为金色
- 前端 `api.ts` 和 `types.ts` 新增 `sort` 字段透传
- i18n 三语新增 `gallery_sort_default/latest/score/likes` 翻译键
- 后端新增测试用例验证排序参数正确传递

### 深色主题与样式统一

- `globals.css` 深色主题 9 个基础色值从中性灰（`8 8 8` ~ `46 46 46`）调整为暖褐色调（`17 16 15` ~ `64 58 52`），整体色温更温暖
- 多个页面和组件中硬编码的 `rgba(18,16,13,…)` 和 `#050505`、`#111111`、`#2b2722` 等色值统一替换为 `rgb(var(--color-surface)/…)`、`bg-void/95`、`bg-surface`、`border-border` 等 CSS 变量写法
- 受影响组件：`gallery/page.tsx`、`reviews/[reviewId]/page.tsx`、`account/favorites/page.tsx`、`account/reviews/page.tsx`、`workspace/page.tsx`、`updates/page.tsx`、`ProPromoCard.tsx`、`ActivationCodeModal.tsx`、`GalleryFilters.tsx`
- Header 和 MarketingHeader 的 `isActive` 判断改为路径前缀匹配，子页面也能正确高亮导航项

### 后端代理 URL 适配

- 新增 `_request_origin()` 和 `_request_url_for()` 辅助函数，读取 `X-Forwarded-Proto` 和 `X-Forwarded-Host` 头
- `_build_photo_proxy_url` 改用 `_request_url_for` 构造 URL，在反向代理（如 Nginx）后面也能生成正确的 `https://` 公网 URL
- 非 localhost 环境自动升级为 HTTPS
- 新增单元测试 `test_build_photo_proxy_url_prefers_https_for_forwarded_requests`

### 画廊卡片图片加载改进

- `GalleryCardImage` 从 `next/image` 的 `Image` 组件彻底切换到原生 `<img>`（之前部分场景已切换）
- 新增 fallback 链路：优先加载 `photo_thumbnail_url`，失败后回退到 `photo_url`，再次失败才显示占位
- 添加 `loading="lazy"` 和 `decoding="async"` 属性

### 其他

- `.gitignore` 新增 `.claude/` 目录

### 首页更新记录同步

首页 `page.tsx` 底部同时展示博客入口和更新记录入口，`updates_hint_latest` 仍指向当前最新更新条目。本次未更改 `updates-data.ts` 中的条目内容，但需要在下方步骤中同步新条目。

### 影响文件

#### 后端

- `backend/app/api/routes.py`
- `backend/tests/test_public_gallery_route.py`

#### 前端

- `frontend/src/app/globals.css`
- `frontend/src/app/page.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/sitemap.ts`
- `frontend/src/app/updates/page.tsx`
- `frontend/src/app/workspace/page.tsx`
- `frontend/src/app/account/favorites/page.tsx`
- `frontend/src/app/account/reviews/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/app/[locale]/blog/page.tsx` (新增)
- `frontend/src/app/[locale]/blog/BlogIndexClient.tsx` (新增)
- `frontend/src/app/[locale]/blog/[slug]/page.tsx` (新增)
- `frontend/src/app/[locale]/blog/[slug]/BlogPostClient.tsx` (新增)
- `frontend/src/components/billing/ActivationCodeModal.tsx`
- `frontend/src/components/gallery/GalleryCardImage.tsx`
- `frontend/src/components/gallery/GalleryFilters.tsx`
- `frontend/src/components/layout/Footer.tsx`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/MarketingHeader.tsx`
- `frontend/src/components/marketing/ProPromoCard.tsx`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/blog-data.ts` (新增)
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/route-shell.ts`
- `frontend/src/lib/types.ts`

#### 文档/配置

- `.gitignore`
- `docs/changelog/CHANGELOG.md#2026-04-11-blog-gallery-sort-theme` (本文)

### 验证

- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`
- `& "E:\Project Code\PicSpeak\.venv\Scripts\python.exe" -m unittest discover -s backend/tests -p "test_*.py"`

---

<a id="2026-04-10-locale-seo-and-gallery-refactor"></a>

## 2026-04-10 - locale seo and gallery refactor

日期：2026-04-10

### 概览

这次更新主要解决两个问题：一是让中文、英文、日文用户可以通过独立 URL 直接进入对应语言首页，并把多语 SEO 信号补完整；二是把首页、公开长廊、评图页和工作台里零散的多语文案与大块页面逻辑收拢整理，方便继续迭代。

- 新增 `/zh`、`/en`、`/ja` 三个语言固定首页，进入后会直接锁定当前语言
- 首页、公开页面 metadata、`hreflang`、`sitemap` 和 JSON-LD 同步补齐多语 SEO 入口
- 首页价格区、更新记录、联系方式，以及工作台/评图页/长廊的多语文案统一收拢进 i18n
- 公开长廊页拆分为筛选、卡片、分页等独立组件，保留现有体验的同时降低后续维护成本

### 多语言首页与 SEO 路由

- 新增 `frontend/src/app/[locale]/` 路由层，支持 `/zh`、`/en`、`/ja` 三个语言固定首页
- 语言固定首页会通过内层 `I18nProvider` 直接写入当前 locale，避免继续依赖浏览器检测或旧的本地缓存状态
- 语言固定首页为每种语言分别配置了标题、描述、关键词、Open Graph、Twitter 卡片和 JSON-LD
- 根首页、`/affiliate`、`/gallery`、`/updates`、公开评图示例页和 `sitemap` 也同步带上 `canonical` 与 `alternate languages`
- `route-shell` 现在把 `/zh`、`/en`、`/ja` 识别为 marketing 路由，确保这些直达首页继续沿用营销页壳层逻辑

### 页面文案与组件整理

- 首页里原先写死在组件内部的价格、促销、联系方式和“更新记录”提示，改为统一从翻译字典读取
- 工作台“复用上一张照片”区域、评图页收藏返回文案、Pro 转化卡、长廊 SEO 说明都改为使用三语 i18n 键
- 公开长廊页把筛选、卡片、分页抽成 `GalleryFilters`、`GalleryCard`、`GalleryPagination` 等独立组件
- 长廊页内部原先散落在页面文件中的本地化文案与小工具函数得到收敛，页面主体保留数据流和交互编排职责
- 工作台上传预览、模式选择和 CTA 动效也做了同批视觉整理，但不改变已有评图流程

### 首页更新记录同步

- `/updates` 最新一条记录已切换到本次“多语言首页直达、SEO 路由与长廊页面重构”更新
- 首页底部“更新记录”提示已改为指向本次 2026-04-10 更新主题

### 影响文件

#### 前端

- `frontend/src/app/[locale]/layout.tsx`
- `frontend/src/app/[locale]/locales.ts`
- `frontend/src/app/[locale]/page.tsx`
- `frontend/src/app/affiliate/page.tsx`
- `frontend/src/app/gallery/layout.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/layout.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/app/reviews/[reviewId]/layout.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/app/sitemap.ts`
- `frontend/src/app/updates/layout.tsx`
- `frontend/src/app/workspace/page.tsx`
- `frontend/src/components/gallery/GalleryCard.tsx`
- `frontend/src/components/gallery/GalleryCardImage.tsx`
- `frontend/src/components/gallery/GalleryFilters.tsx`
- `frontend/src/components/gallery/GalleryPagination.tsx`
- `frontend/src/components/marketing/ProPromoCard.tsx`
- `frontend/src/lib/i18n.tsx`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/route-shell.ts`
- `frontend/src/lib/updates-data.ts`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-04-10-locale-seo-and-gallery-refactor`
- `docs/changelog/CHANGELOG_WORKFLOW.md`

### 验证

- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`

---

<a id="2026-04-09-gallery-ranking-and-quality-gates"></a>

## 2026-04-09 - gallery ranking and quality gates

日期：2026-04-09

### 概览

这次更新围绕公开影像长廊的排序质量、图片加载稳定性和前端质量门展开，目标是让用户更容易先看到分数更高、同时又较新的作品，并且避免长廊卡片在开发环境里出现图片加载失败或前端 lint 无法运行的问题。

- 公开影像长廊改为按“分数优先、发布时间次优先”的组合热度排序
- 长廊分页游标升级为稳定游标，避免组合排序下翻页重复或漏项
- 修复 `next/image` 远程源配置缺失导致的开发环境报错
- 长廊卡片图片恢复为更稳定的原生 `<img>` 渲染路径，避免缩略图可请求但不显示
- 前端补齐 ESLint 配置，`npm run lint` 不再进入交互模式

### 影像长廊排序

- 后端 `/gallery` 查询不再只按 `gallery_added_at` 倒序，而是改为组合排序分
- 排序分由 `final_score` 和发布时间新鲜度共同组成，其中分数权重更高
- 当前权重为：分数 `0.6`，时间 `0.4`
- 时间衰减采用 `45` 天半衰期，越新的作品会获得更高的新鲜度加成
- 这样可以保证明显高分的作品优先，同时让分数接近时的新作品更容易排到前面

### 分页与游标稳定性

- 长廊排序改为组合分后，原先只基于发布时间的分页游标已经不够稳定
- 新游标现在同时编码：组合排序分、`gallery_added_at`、数据库 `id`
- 翻页过滤逻辑也同步改为三段式比较，避免出现同一张卡片在翻页时重复出现，或某些卡片被跳过
- 兼容旧游标格式，旧的仅时间游标仍可解析

### 图片加载与前端质量门

- `next.config.js` 现在显式允许 `http://localhost:8000` 和 `http://127.0.0.1:8000` 作为图片源，并会自动吸收 `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_SITE_URL`
- 长廊卡片在尝试改为 `next/image` 后出现了可请求但不可见的渲染问题，因此主图、背景图和头像恢复成原生 `<img>`，优先保证稳定显示
- 评图详情页和缓存缩略图组件保留了原生 `<img>` 的 ESLint 例外说明，因为这些场景依赖 blob / object URL 或缩放原图
- 前端新增 `.eslintrc.json` 和 `.eslintignore`，并把 `lint` 脚本切换到 ESLint CLI，后续可以稳定跑进 CI 或本地检查
- `account/usage` 页面补齐 Hook 依赖，避免用户状态变化时的潜在同步问题

### 影响文件

#### 后端

- `backend/app/api/routes.py`
- `backend/tests/test_public_gallery_route.py`

#### 前端

- `frontend/next.config.js`
- `frontend/package.json`
- `frontend/.eslintrc.json`
- `frontend/.eslintignore`
- `frontend/src/app/account/usage/page.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/components/ui/CachedThumbnail.tsx`
- `frontend/src/lib/updates-data.ts`
- `frontend/src/app/page.tsx`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-04-09-gallery-ranking-and-quality-gates`

### 验证

- `cd frontend && npm run lint`
- `cd frontend && npm run build`
- `.\.venv\Scripts\python -m pytest backend -q`

---

<a id="2026-04-07-activation-code-billing"></a>

## 2026-04-07 - activation code billing

日期：2026-04-07

### 概览

这次更新围绕中文用户的 Pro 开通与续期链路展开，目标是把“国内购买 -> 收到激活码 -> 站内兑换 -> 自动同步会员状态”这条路径补完整，同时把相关入口同步到首页、评图页、营销卡片和账户页。

- 后端新增激活码订阅能力，支持 30 天 Pro 开通与续期
- 中文环境下的 Pro 购买入口统一改为前往爱发电，下单后通过激活码在站内兑换
- 账户页能够识别激活码来源的 Pro，正确展示到期时间、无自动续费状态和续期入口
- 鉴权与 webhook 现在复用同一套订阅权限判断，过期订阅会正确回落到 `free` 或 `guest`
- 同步补上激活码生成脚本、后端测试覆盖，以及首页更新记录

### 激活码订阅链路

- 新增 `billing_activation_codes` 表，用来存储激活码哈希、批次、时长、兑换状态和过期信息
- 新增 `/billing/activation-code/redeem` 接口，登录用户可直接提交激活码完成开通
- 激活码兑换后会生成或复用 `activation_code` 类型订阅，并把 Pro 到期时间顺延 `30` 天
- 如果用户已经有激活码 Pro 且尚未到期，新兑换的时长会接在原到期时间之后，而不是覆盖
- Lemon Squeezy 订阅与激活码订阅现在共用 `billing_access.py` 内的权限判断与计划同步逻辑

### 中文购买与账户页

- 中文环境下的 Pro 购买按钮统一改为跳转爱发电商品页
- 购买提示从“微信联系购买”改为“下单后输入激活码开通 30 天 Pro”
- 账户额度页新增“国内支付与激活码开通”说明区，明确展示购买、收码、兑换三步流程
- 额度页新增激活码兑换弹窗，支持直接输入激活码并在成功后刷新当前套餐状态
- 当 Pro 来源于激活码时，账户页会展示“当前账号通过激活码开通，无自动续费”，并将原订阅管理按钮替换为续费入口

### 页面入口与工程补充

- 首页定价区按钮、通用 Pro 转化卡和额度页都新增“输入激活码”入口
- 评图详情页复用同样的中文 Pro 转化文案，支持直接走购买或兑换路径
- 新增 `backend/scripts/generate_activation_codes.py`，可批量生成激活码与 SQL 种子数据
- 新增 `backend/tests/test_billing_activation_access.py`，覆盖到期降级、guest 保持 guest、激活码续期等场景
- 评图详情页的大量文案与解析辅助函数抽离到 `frontend/src/lib/review-page-copy.ts`
- `frontend/next.config.js` 为非开发构建切换到内存缓存，减少写盘缓存带来的构建环境问题

### 首页更新记录同步

- `/updates` 最新一条记录已切换到本次“激活码开通与订阅同步”更新
- 首页底部“更新记录”提示文案已改为指向本次激活码与国内支付链路更新

### 影响文件

#### 后端

- `backend/app/api/deps.py`
- `backend/app/api/routes.py`
- `backend/app/db/bootstrap.py`
- `backend/app/db/models.py`
- `backend/app/schemas.py`
- `backend/app/services/billing_access.py`
- `backend/app/services/lemonsqueezy_webhooks.py`
- `backend/scripts/generate_activation_codes.py`
- `backend/tests/test_billing_activation_access.py`
- `create_schema.sql`

#### 前端

- `frontend/next.config.js`
- `frontend/src/app/account/usage/page.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/components/billing/ActivationCodeModal.tsx`
- `frontend/src/components/home/HomeCheckoutButton.tsx`
- `frontend/src/components/marketing/ProPromoCard.tsx`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/pro-checkout.ts`
- `frontend/src/lib/review-page-copy.ts`
- `frontend/src/lib/types.ts`
- `frontend/src/lib/updates-data.ts`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-04-07-activation-code-billing`

### 验证

- `cd backend && python -m unittest tests.test_billing_activation_access`
- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`

---

<a id="2026-04-01-audit-score-gallery-polish"></a>

## 2026-04-01 - audit score gallery polish

日期：2026-04-01

### 概览

这次更新主要围绕公开长廊审核、评图结果表达，以及长廊卡片展示稳定性做了一轮收口：

- 公开长廊图片审核 prompt 改为“只拦截明确违规内容”，降低对泳装、时尚摄影、非露点贴身服装等内容的误杀
- 评图详情页把最终得分文案从 5 档粗分类细化到 10 档，并补齐中英日三套本地化标签
- 公开长廊卡片统一改为留白包裹 + 背景虚化的缩略图展示方式，横图不再被列表卡片硬裁切
- 补上内容审核 prompt 的回归测试，并整理本地忽略规则，避免 `.vercel` 与本地环境文件进入工作区

### 公开长廊审核收紧误杀

- 内容审核 prompt 现在明确要求“只拦截高置信度违规内容”，并把判断边界写清楚
- 正常人像、时尚摄影、泳装、健身、舞蹈、孕妇照、非露点内衣或贴身服装、艺术化人体表达等内容默认倾向 `safe`
- 如果只有性感氛围、姿势撩人或衣着较少，但没有明确露点或露骨性行为，模型应给出较低 `nsfw_score`，而不是直接拦截
- 无法确定时默认倾向 `safe`，减少公开长廊因为审核过度保守而丢图

### 评图得分文案细化

- 评图详情页不再只显示“优秀 / 良好 / 中等”这类粗粒度标签
- 最终分数现在会先四舍五入到 `1` 到 `10` 的整数档位，再映射到对应文案
- 中文、英文、日文都补齐了 10 档结果标签，让用户看到的总结语更贴近实际分数区间
- 这次调整只改展示层，不改原始评分逻辑

### 长廊卡片展示优化

- 公开长廊卡片去掉了按横竖图分支渲染的逻辑，统一使用 `object-contain`
- 横图会放在带留白的容器里展示，外层保留模糊背景，既不拉伸也不再把主体裁掉
- 这样可以减少卡片因图片方向切换而出现的跳变，同时让不同构图在列表里更稳定

### 工程补充

- 新增内容审核 prompt 回归测试，锁住“常见边界内容应默认通过”的行为
- 根目录和前端目录补充忽略 `.vercel` 与本地环境文件的规则，减少无关改动进入 Git 工作区

### 影响文件

#### 前端

- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/updates-data.ts`
- `frontend/.gitignore`

#### 后端

- `backend/app/services/content_audit.py`
- `backend/tests/test_content_audit.py`
- `.gitignore`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-04-01-audit-score-gallery-polish`

### 验证

- `cd backend && python -m unittest tests.test_content_audit`
- `cd frontend && npm run typecheck`

---

<a id="2026-03-28-home-review-gallery-refresh"></a>

## 2026-03-28 - home review gallery refresh

日期：2026-03-28

### 概览

这次更新主要围绕三个方向收口：

- 首页继续做轻量化和体验打磨，统一顶栏样式，补上注册入口，并修掉头像显示和 Pro 卡片 tips 被截断的问题
- 评图详情页修复了“单条建议被拆成多条”的展示错误，同时优先复用本地上传预览，减少图片显示失败
- 公开长廊补强分页体验与缩略图链路，新增可回填的 gallery thumbnail 脚本与测试，降低首屏图像带宽

### 首页与入口体验

- 首页顶栏已统一回应用内的标准 Header，导航、语言切换、主题切换和右侧操作区与工作台页保持一致
- 首页 CTA 区现在同时提供“立即登录”和“立即注册”
- 登录后的头像展示改为紧凑容器，不再被固定宽度占位框挤压
- Pro 促销卡底部的支付 tips 现在可以完整展示，不再被插槽高度裁掉
- 首页 FAQ、登录、注册、结账按钮与背景特效继续保持按需挂载，避免把不必要的交互逻辑压进首屏

### 评图详情修复

- 建议列表的切分逻辑做了收紧：已经识别为“观察 / 原因 / 可执行动作”的完整建议，不会再因为分号被拆成三张卡片
- 评图详情页优先读取本地上传后的预览地址，减少回看历史时图片丢失或加载失败
- 详情大图改为直接使用浏览器图片元素，减少额外包装带来的显示问题

### 公开长廊与缩略图链路

- 长廊分页新增首页、末页、页码跳转和当前区间显示，翻页反馈更直接
- 公开长廊入选时会生成专用的 `gallery thumbnail`，并使用长期缓存策略返回给列表卡片
- 长廊卡片优先使用专用缩略图，不再为列表展示优先请求原图
- 新增 `backfill_gallery_thumbnails.py`，可以为已审核通过的公开作品批量补齐缩略图
- 增加了缩略图生成、公开长廊返回字段和回填脚本的测试覆盖

### 首页更新记录同步

- `/updates` 页面的最新一条已切换到本次更新
- 首页底部“更新记录”入口文案已同步指向本次首页 / 评图 / 长廊整理

### 影响文件

#### 前端

- `frontend/src/app/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/layout.tsx`
- `frontend/src/components/home/*`
- `frontend/src/components/layout/SiteChrome.tsx`
- `frontend/src/components/performance/PerformanceTelemetry.tsx`
- `frontend/src/components/ui/DeferredBackgroundEffect.tsx`
- `frontend/src/components/providers/AppProviders.tsx`
- `frontend/src/lib/i18n.tsx`
- `frontend/src/lib/i18n-zh.ts`
- `frontend/src/lib/i18n-en.ts`
- `frontend/src/lib/i18n-ja.ts`
- `frontend/src/lib/route-shell.ts`
- `frontend/src/lib/updates-data.ts`
- `frontend/package.json`
- `frontend/tsconfig.typecheck.json`

#### 后端

- `backend/app/api/routes.py`
- `backend/scripts/backfill_gallery_thumbnails.py`
- `backend/tests/test_backfill_gallery_thumbnails_script.py`
- `backend/tests/test_gallery_thumbnail_flow.py`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-03-28-home-review-gallery-refresh`

### 验证

- `cd frontend && npm run typecheck`
- `cd frontend && npm run build`

---

<a id="2026-03-27-gallery-navigation-and-filters"></a>

## 2026-03-27 - gallery navigation and filters

日期：2026-03-27

### 概览

这次更新继续围绕公开影像长廊打磨，重点解决三类问题：一是从长廊进入详情后返回时，列表会丢失原来的分页与滚动位置；二是长廊还缺少和评图历史一致的筛选能力；三是卡片图片仍可能请求原图，不够节制。

- 公开影像长廊新增与评图历史一致的筛选项：开始时间、结束时间、最低评分、最高评分、图片类型
- 长廊筛选状态现在同步到 URL，浏览器前进/后退可恢复当前筛选条件
- 长廊列表状态按当前筛选条件单独缓存，进入详情再返回时可恢复已加载页、当前页和滚动位置
- 长廊卡片改为只使用缩略图，不再优先请求原图，同时继续使用较高清晰度缩略图
- 首页更新记录与 `/updates` 页面已同步切换到本次更新

### 公开长廊筛选

- 公开长廊页新增筛选面板，交互与“我的历史”保持一致
- 筛选参数直接写入 `/gallery` 查询串，便于分享、刷新和浏览器历史恢复
- 后端 `/gallery` 接口补充支持：
  - `created_from`
  - `created_to`
  - `min_score`
  - `max_score`
  - `image_type`
- `total_count` 也会按当前筛选结果返回，避免头部计数与实际列表不一致

### 返回恢复与浏览器历史

- 从长廊卡片进入详情前，会保存当前筛选条件下的列表页状态
- 返回长廊时，会优先恢复：
  - 已加载分页数据
  - 当前分页索引
  - 页面滚动位置
  - 最近点击的卡片定位
- 恢复状态按“当前筛选条件”分桶保存，不同筛选结果之间互不污染
- 详情页返回逻辑同时兼容浏览器前进/后退键与页面内返回按钮

### 图片加载策略

- 长廊卡片改为只读取 `photo_thumbnail_url`
- 不再因为卡片展示去优先请求 `photo_url`
- 继续沿用公开长廊接口提供的较高分辨率缩略图，兼顾带宽与清晰度

### 影响文件

#### 前端

- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/lib/gallery-navigation.ts`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/types.ts`
- `frontend/src/app/updates/page.tsx`
- `frontend/src/app/page.tsx`

#### 后端

- `backend/app/api/routes.py`
- `backend/tests/test_public_gallery_route.py`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-03-27-gallery-navigation-and-filters`

### 验证

- `cd frontend && npx tsc --noEmit` 通过
- `.\.venv\Scripts\python.exe -m unittest backend.tests.test_public_gallery_route` 通过

---

<a id="2026-03-25-pro-launch-checkout"></a>

## 2026-03-25 - pro launch checkout

日期：2026-03-25

### 概览

这次更新围绕 Pro 首发优惠和购买链路展开，目标是让用户从看到优惠、理解权益到进入支付的路径更短、更清晰。

- 全站统一 Pro 首发优惠文案，当前价格调整为 `$2.99/月`，并明确为网站运营初期 `25% OFF`
- 工作台、结果页、影像长廊、额度页与首页定价区统一补强 Pro 入口
- 促销按钮不再先跳到额度页，而是直接请求 `checkout_url` 后进入支付流程
- 中文环境下增加国内支付提示，告知用户可通过微信 `Asa-180` 联系购买，并提供优惠价
- 修复开发环境启动前清空 `.next` 带来的不稳定问题

### Pro 优惠表达统一

- 首页定价区、页内促销卡、额度页等位置统一展示 `$2.99/月` 与划线原价 `$3.99`
- 统一强调“网站运营初期 25% OFF”的首发优惠语境
- Pro 用户文案改成面向真实用户的权益确认，不再出现内部验收式表达

### 转化入口增强

- 工作台新增更靠下的 Pro 转化卡片，减少对上传主流程的打断
- 结果页保留升级入口，并根据额度与结果状态强化升级理由
- 影像长廊新增从案例浏览切换到深度分析的转化入口
- 额度页、首页定价区同步升级为首发优惠表达

### 购买链路更新

- 所有促销卡和首页 Pro 购买按钮改为直接拉取 `checkout_url`
- 用户点击“领取 Pro 首发价”后直接进入支付，不再先绕到 `/account/usage`
- 额度页原有购买按钮保留，但与其他入口使用同一条 checkout 链路

### 中文支付提示

- 当用户语言为中文时，在所有直达 checkout 的“领取 Pro 首发价”按钮下方补充提示
- 提示内容为：当前暂未接入国内支付渠道，国内用户可添加微信 `Asa-180` 购买，另有优惠价

### 开发与文档

- `frontend/package.json` 中的 `dev` 脚本改为直接执行 `next dev`
- 新增 `dev:clean` 以便在需要时手动清理 `.next`
- 联盟资料、多语言文案与首页更新记录同步更新

### 影响文件

#### 文案与前端

- `frontend/src/components/marketing/ProPromoCard.tsx`
- `frontend/src/lib/pro-checkout.ts`
- `frontend/src/app/page.tsx`
- `frontend/src/app/workspace/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/account/usage/page.tsx`
- `frontend/src/lib/i18n.tsx`

#### 配置与文档

- `frontend/package.json`
- `docs/marketing/affiliate-program-profile.md`
- `docs/changelog/CHANGELOG.md#2026-03-25-pro-launch-checkout`

### 验证

- `cd frontend && npm run build` 通过

---

<a id="2026-03-24-score-upgrade"></a>

## 2026-03-24 - score upgrade

日期：2026-03-24

### 概览

这次更新聚焦在评分体系与公开长廊展示逻辑的统一。目标不是把分数抬高，而是让新一轮评图更严格、更稳定，同时避免 `flash` 和 `pro` 因为文案深度不同而出现过大的分差。

### 统一评分口径

- 评分请求的温度下调到 `0`，减少同图重复评测时的随机波动
- 评图流程拆成两步：先锁定分数，再按模式生成文案
- `flash` 与 `pro` 共用同一轮评分结果，不再因为分析长度不同而直接拉开分差
- `flash` 现在输出更短的摘要式建议，`pro` 输出更完整的展开分析

### 长廊展示调整

- 公开长廊继续不设置硬性分数门槛，作品是否展示仍以公开状态和审核通过为准
- 新增“推荐”标记，用相对分位而不是绝对分数来识别当前长廊中的靠前作品
- 推荐逻辑优先参考同 `image_type` 的样本分布，样本不足时回退到全局长廊分布

### 评分版本与用户提示

- 新评图结果新增 `score_version` 字段，当前版本为 `score-v2-strict`
- 旧作品会保留原有结果，并按 `legacy` 版本处理
- 公开长廊新增常驻说明，明确告知用户从 2026 年 3 月 24 日开始评分标准已经升级
- 长廊中的旧作品与新作品可能存在评分口径差异，后续可以按 `score_version` 继续扩展展示策略

### 影响文件

#### 后端

- `backend/app/services/ai.py`
- `backend/app/api/routes.py`
- `backend/app/services/review_task_processor.py`
- `backend/app/schemas.py`

#### 前端

- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/updates/page.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/lib/types.ts`
- `frontend/src/lib/i18n.tsx`

#### 测试

- `backend/tests/test_ai_prompt.py`
- `backend/tests/test_public_gallery_route.py`

### 验证

- `.\.venv\Scripts\python.exe -m unittest backend.tests.test_ai_prompt backend.tests.test_public_gallery_route` 通过
- `cd frontend && npx tsc --noEmit` 通过

---

<a id="2026-03-22-gallery-likes"></a>

## 2026-03-22 - gallery likes

日期：2026-03-22

### 概览

这次更新包含两部分：一是公开影像长廊新增可持久化点赞功能，并明确收紧为“游客只能浏览，不能点赞”；二是补了一轮页面级 SEO 优化，统一 metadata、robots 与 sitemap 策略。

### 公开长廊点赞

- 公开影像长廊卡片新增点赞按钮与点赞数展示
- 点赞状态改为后端持久化存储，不再是前端临时状态
- `/gallery` 返回新增：
  - `like_count`
  - `liked_by_viewer`
- 新增公开长廊点赞与取消点赞接口，支持已登录用户切换点赞状态

### 游客权限收紧

- 游客仍可正常浏览公开影像长廊
- 游客点击点赞时，前端会直接提示需要登录
- 后端接口也会对游客点赞请求返回 `403`，避免绕过前端限制

### 数据与接口

- 新增 `review_likes` 表，用于记录用户对公开长廊作品的点赞关系
- 运行时 schema 初始化会自动创建点赞表与相关索引
- 长廊列表接口在带登录态访问时，会返回当前访问者是否已点赞

### SEO 优化

- 新增 `frontend/src/lib/seo.ts`，集中维护可索引与禁止索引的 robots 配置
- 公开页面补充更完整的标题、描述与 canonical：
  - `/gallery`
  - `/updates`
  - `/affiliate`
  - 示例评图详情页
- 私有或不适合收录的页面统一加 `noindex`：
  - 账户页
  - 登录页
  - 工作台
  - 任务进度页
  - 支付成功页
  - 分享结果页
  - 错误页
- `sitemap` 调整为更偏公开内容导向，补强 `/gallery`、`/affiliate`、`/updates` 等页面权重
- affiliate 页面补充了更适合搜索与转化的说明内容，承接“摄影创作者 / 教学 / 联盟推广”等意图

### 影响文件

#### 后端

- `backend/app/db/models.py`
- `backend/app/db/bootstrap.py`
- `backend/app/schemas.py`
- `backend/app/api/routes.py`

#### 前端

- `frontend/src/lib/types.ts`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/i18n.tsx`
- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/gallery/layout.tsx`
- `frontend/src/app/updates/page.tsx`
- `frontend/src/app/updates/layout.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/lib/seo.ts`
- `frontend/src/app/sitemap.ts`
- `frontend/src/app/affiliate/page.tsx`
- `frontend/src/components/marketing/AffiliatePageContent.tsx`
- `frontend/src/app/reviews/[reviewId]/layout.tsx`
- `frontend/src/app/workspace/layout.tsx`
- `frontend/src/app/tasks/[taskId]/layout.tsx`
- `frontend/src/app/account/layout.tsx`
- `frontend/src/app/account/reviews/layout.tsx`
- `frontend/src/app/account/usage/layout.tsx`
- `frontend/src/app/auth/layout.tsx`
- `frontend/src/app/error/layout.tsx`
- `frontend/src/app/payment-success/layout.tsx`
- `frontend/src/app/share/[shareToken]/layout.tsx`
- `frontend/src/app/photos/[photoId]/reviews/layout.tsx`

#### 测试

- `backend/tests/test_public_gallery_route.py`
- `backend/tests/test_gallery_like_route.py`

### 验证

- `.\.venv\Scripts\python.exe -m unittest discover -s backend/tests -p "test_*gallery*.py"` 通过
- `cd frontend && npx tsc --noEmit` 通过
- `cd frontend && npm run lint`
  - 未执行完成；当前仓库还未初始化 ESLint，`next lint` 会进入交互式配置

---

<a id="2026-03-21-strict-scoring"></a>

## 2026-03-21 - strict scoring

日期：2026-03-21

### 概览

这次更新聚焦两件事：一是收紧 AI 评图 prompt，让整体打分口径更严格、更稳定；二是修复公开影像长廊头部“已收录”数字在第一页只显示当前页数量的问题。

### 评分标准收紧

- 评图 prompt 升级为 `photo-review-v4-strict`
- 明确要求普通照片主要落在 3-6 分区间
- 7 分必须建立在多个维度都明显扎实的前提上
- 8 分必须接近作品集级别且没有明显短板
- 9-10 分被明确限定为极少出现
- 禁止因为“电影感”“情绪感”“风格化”或被摄体本身讨喜而主动抬分
- system prompt 同步收紧，避免模型在系统层面回到偏宽松口径

### 影像长廊计数修复

- `/gallery` 接口新增返回 `total_count`
- 长廊页头部“已收录”改为显示真实总收录数，而不是当前已加载条数
- 修复后，第一页就会显示完整收录数量，不必翻到下一页才看到正确数字

### 历史筛选日期显示优化

- 将评图历史筛选日期显示统一为 `yyyy/mm/dd`，不再跟随浏览器本地化显示成“日”
- 将可见文本格式与日历选择器拆开，解决 `yyyy/mm/日` 这类显示问题
- 补充明显的非法日期提示，输入无效日期时会显示红框与错误文案，并禁用“应用筛选”
- 将筛选区的双列布局延后到更宽断点，给日期字段留出更稳定的显示空间

### 评图历史缩略图回退修复

- 修复评图历史卡片里缩略图加载失败后仍停留在浏览器破图状态的问题
- 缩略图失败时现在会正确回退到原图 URL
- 只有缩略图和原图都失败时，才进入最终失败态

### 影响文件

#### 后端

- `backend/app/services/ai.py`
- `backend/app/api/routes.py`
- `backend/app/schemas.py`

#### 前端

- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/account/reviews/page.tsx`
- `frontend/src/components/ui/CachedThumbnail.tsx`
- `frontend/src/app/updates/page.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/lib/types.ts`
- `frontend/src/app/globals.css`

#### 测试

- `backend/tests/test_ai_prompt.py`
- `backend/tests/test_public_gallery_route.py`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-03-21-strict-scoring`

### 验证

- `.\.venv\Scripts\python.exe -m unittest discover -s backend/tests -p "test_ai_prompt.py"` 通过
- `.\.venv\Scripts\python.exe -m unittest discover -s backend/tests -p "test_public_gallery_route.py"` 通过
- `cd frontend && npm exec tsc -- --noEmit` 通过

---

<a id="2026-03-20-gallery"></a>

## 2026-03-20 - gallery

日期：2026-03-20

### 概览

这次更新围绕“公开影像长廊”继续打磨，重点补齐了公开浏览、加入前审核、游客只读、历史记录筛选可用性，以及长廊页卡片清晰度与分页体验。

### 公开影像长廊

- 长廊改为后端统一管理的公开展示模式，不再依赖前端本地 `localStorage`
- 全站用户与游客都可以浏览公开长廊
- 只有通过长廊审核的作品会出现在公开长廊
- 长廊卡片改为优先加载原图，失败时回退到更大的高分辨率缩略图，减少糊图问题
- 长廊页面新增稳定分页，支持按页浏览作品
- 卡片右下角展示作品所属用户标识与用户名，底部文字信息进一步收敛

### 加入长廊与审核

- 评图流程中的图片审核阶段已移除，不再影响正常出结果
- 图片审核改为在“加入影像长廊”前触发
- `IMAGE_AUDIT_ENABLED` 现在专门用于控制“加入长廊前审核”是否启用，默认开启
- 加入长廊时会默认同步加入收藏
- 提示文案明确说明：
  - 公开长廊为全站可见
  - 图片会先经过审核
  - 审核通过后才会进入公开长廊
  - 后续可在历史记录详情页移出长廊
- 游客只能浏览公开长廊，不能提交作品到长廊

### 结果页长廊引导

- 结果页中的“加入影像长廊”引导卡片现在只对总分 6 分及以上作品显示
- 卡片文案调整为更积极的鼓励式表达，同时保留审核与收藏规则说明
- 从公开长廊进入详情页时，个人操作按钮仍保持隐藏，避免公共展示页出现个人管理入口

### 历史记录页优化

- 调整筛选区日期输入框宽度，避免日期显示不完整
- 修复暗色主题下原生日期选择器对比度不足的问题
- 历史记录列表补充“长廊审核未通过”状态标签，便于快速识别

### 影响文件

#### 后端

- `backend/app/api/routes.py`
- `backend/app/core/config.py`
- `backend/app/services/review_task_processor.py`
- `backend/app/db/models.py`
- `backend/app/db/bootstrap.py`
- `backend/app/schemas.py`

#### 前端

- `frontend/src/app/gallery/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/app/account/reviews/page.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/app/updates/page.tsx`
- `frontend/src/app/globals.css`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/types.ts`
- `frontend/src/lib/i18n.tsx`

#### 文档

- `docs/changelog/CHANGELOG.md#2026-03-20-gallery`

### 验证建议

- `cd frontend && npm run build`
- `e:\Project Code\PicSpeak\.venv\Scripts\python.exe -m unittest backend.tests.test_review_history_helpers backend.tests.test_settings_defaults`

---

<a id="2026-03-20"></a>

## 2026-03-20

日期：2026-03-20

### 概览

这次更新围绕“历史记录与复盘能力”继续补齐了前后端闭环，并新增了收藏能力与站内整理入口。重点不在大改视觉，而在把已有后端能力真正接到前端，让历史筛选、分享导出、再次分析、收藏沉淀都能直接使用。

### 后端能力接入与同步

#### 历史记录

- 支持分页查询历史记录
- 支持按时间范围筛选
- 支持按评分区间筛选
- 支持按图片类型筛选
- 历史卡片同步展示图片类型、分享状态、关联复盘状态

#### 结果分享与导出

- 结果页分享按钮改为调用后端分享接口
- 分享时使用独立 `share_token` / 公开页面地址
- 结果页导出按钮改为调用后端简版导出接口
- 导出内容改为后端结构化结果数据，便于复用和归档

#### 再次分析

- 结果页“再次点评”会携带 `source_review_id`
- 工作台支持复用上一条分析对应的照片直接再次发起分析
- 同时保留切换为重新上传新照片的入口

### 收藏能力

#### 结果页

- 新增收藏 / 取消收藏按钮
- 收藏状态写入后端 `review meta`
- 收藏操作会即时更新当前页面状态反馈

#### 我的收藏

- 新增“我的收藏”页面
- 展示已收藏的评图结果
- 支持在收藏列表中直接取消收藏
- 入口放到头像旁下拉菜单中，避免主导航过载

### 导航与页面整理

- 首页保留主转化路径不变
- 新增低曝光“更新记录”入口，不抢占主按钮注意力
- 新增站内更新记录页，方便查看近期变更

### 影响文件

#### 文档

- `docs/changelog/CHANGELOG.md#2026-03-20`

#### 前端

- `frontend/src/app/account/reviews/page.tsx`
- `frontend/src/app/account/favorites/page.tsx`
- `frontend/src/app/reviews/[reviewId]/page.tsx`
- `frontend/src/app/workspace/page.tsx`
- `frontend/src/app/updates/page.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/types.ts`

### 验证

- `cd frontend && npm run build` 通过
