<template>
  <div class="theme-check">
    <!-- ==================== 说明 ==================== -->
    <el-card class="panel" shadow="never">
      <template #header>
        <span class="panel__title">主题预览：调色板与组件</span>
      </template>

      <p class="panel__hint">
        本页只做展示：改 <code>baseTheme.scss</code>（§1 的 SCSS 变量 + §3 / §3.1 的覆盖），
        下面所有组件会立刻跟着变，不需要动本文件。想加某个组件的演示，就往对应分组里补一段。<br />
        主色判据：应为 <code>#2563eb</code>（靛蓝），而不是 element-plus 默认的
        <code>#409eff</code>（浅天蓝），两者色相差距明显，肉眼一眼可分。
        圆角判据：卡片、弹窗、浮层都应是 <code>8px</code> —— element-plus 把浮层、MessageBox
        等处的圆角硬编码成 <code>4px</code> 且不跟随 <code>--el-border-radius-base</code>， 已在
        §3.1 用组件级选择器逐个覆盖。
      </p>
    </el-card>

    <!-- ==================== 1. 调色板 ==================== -->
    <el-card class="panel" shadow="never" header="调色板与 CSS 变量">
      <!-- 色卡背景直接吃 --el-color-* 变量，改主题后这里立刻变色 -->
      <div v-for="t in TYPES" :key="t.key" class="swatch-row">
        <span class="swatch-row__label">{{ t.label }}</span>
        <div class="swatch-row__list">
          <div v-for="s in STEPS" :key="s" class="swatch-row__item">
            <span
              class="swatch-row__chip"
              :style="{ background: `var(--el-color-${t.key}${s})` }"
            />
            <span class="swatch-row__name">{{ s || 'base' }}</span>
          </div>
        </div>
      </div>

      <div class="row" style="margin-top: 16px">
        <span class="row__label">圆角三档</span>
        <div class="radius-box" style="border-radius: var(--el-border-radius-base)">base</div>
        <div class="radius-box" style="border-radius: var(--el-border-radius-small)">small</div>
        <div class="radius-box" style="border-radius: var(--el-border-radius-round)">round</div>
      </div>

      <p class="panel__hint">
        色阶要成套看：CSS 变量方案没有派生能力，改了主色<strong>不会</strong>自动带动
        light-3/5/7/8/9 与 dark-2，只有 base 变了而色阶没变的话，hover / disabled / plain
        态的观感会立刻变脏。<br />
        <code>error</code> 在 element-plus 里是独立的一套变量（默认与 danger 同值），必须
        单独覆盖，否则表单校验红字和 alert 的 error 态会保持默认色 —— 这是最容易漏的一项。<br />
        以下几处圆角是<strong>刻意不跟随</strong> <code>--el-border-radius-base</code> 的：
        <code>--el-tag-border-radius</code> <code>4px</code>、
        <code>--el-pagination-border-radius</code> <code>2px</code>、
        <code>--el-slider-border-radius</code> <code>3px</code> —— 标签、分页按钮、滑块轨道
        这种小元素用 8px 会显得过圆。<br />
        <code>--el-fill-color-lighter</code> 同样<strong>刻意不覆盖</strong>（保持 element 默认的
        <code>#fafafa</code>），理由见 baseTheme.scss §3 的注释：admin 色板里同层的
        <code>#f0f2f5</code> 比表格表头 <code>#f5f7fa</code> 还深，直接映射会让斑马纹比表头更深、
        层次反转；斑马纹改由组件级选择器单独指定。
      </p>
    </el-card>

    <!-- ==================== 2. 基础控件 / 表单 / 上传 ==================== -->
    <el-card class="panel" shadow="never" header="基础控件、表单与上传">
      <div class="row">
        <span class="row__label">Button 实心</span>
        <el-button type="primary">primary</el-button>
        <el-button type="success">success</el-button>
        <el-button type="warning">warning</el-button>
        <el-button type="danger">danger</el-button>
        <el-button type="info">info</el-button>
      </div>

      <div class="row">
        <span class="row__label">Button plain</span>
        <el-button type="primary" plain>primary</el-button>
        <el-button type="success" plain>success</el-button>
        <el-button type="warning" plain>warning</el-button>
        <el-button type="danger" plain>danger</el-button>
        <el-button type="info" plain>info</el-button>
      </div>

      <div class="row">
        <span class="row__label">Button 圆角 / 禁用 / loading</span>
        <el-button type="primary" round>round → 24px</el-button>
        <el-button type="primary" disabled>disabled</el-button>
        <el-button type="primary" plain disabled>plain disabled</el-button>
        <el-button type="primary" link>link</el-button>
        <el-button type="primary" loading>loading</el-button>
        <el-button-group>
          <el-button>左</el-button>
          <el-button>中</el-button>
          <el-button>右</el-button>
        </el-button-group>
      </div>

      <div class="row">
        <span class="row__label">Input / Select</span>
        <el-input v-model="form.username" placeholder="请输入" style="width: 180px" clearable />
        <el-input
          v-model="form.memo"
          placeholder="textarea"
          type="textarea"
          :rows="1"
          style="width: 180px"
        />
        <el-select v-model="form.role" placeholder="请选择" style="width: 160px">
          <el-option label="管理员" value="admin" />
          <el-option label="普通用户" value="user" />
        </el-select>
        <el-select
          v-model="form.roles"
          multiple
          collapse-tags
          placeholder="多选（看 light-9 底色 / light-8 描边）"
          style="width: 240px"
        >
          <el-option v-for="r in ROLES" :key="r.value" :label="r.label" :value="r.value" />
        </el-select>
        <el-date-picker
          v-model="form.date"
          type="date"
          placeholder="选择日期"
          style="width: 180px"
        />
        <el-date-picker
          v-model="form.range"
          type="daterange"
          start-placeholder="开始"
          end-placeholder="结束"
          style="width: 260px"
        />
      </div>

      <div class="row">
        <span class="row__label">Time / Cascader / Tree</span>
        <el-time-picker v-model="form.time" placeholder="选择时间" style="width: 160px" />
        <el-cascader
          v-model="form.city"
          :options="CITIES"
          placeholder="级联选择"
          style="width: 200px"
        />
        <el-tree-select
          v-model="form.dept"
          :data="DEPTS"
          placeholder="树形选择"
          style="width: 200px"
          check-strictly
        />
      </div>

      <div class="row">
        <span class="row__label">InputNumber / Slider</span>
        <el-input-number v-model="form.count" :min="0" :max="100" />
        <div style="width: 200px">
          <el-slider v-model="form.percent" />
        </div>
        <el-rate v-model="form.score" show-score />
        <el-color-picker v-model="form.color" />
      </div>

      <div class="row">
        <span class="row__label">Radio</span>
        <el-radio-group v-model="form.gender">
          <el-radio value="male">男</el-radio>
          <el-radio value="female">女</el-radio>
        </el-radio-group>
        <el-radio-group v-model="form.level">
          <el-radio-button value="a">按钮态 A</el-radio-button>
          <el-radio-button value="b">B</el-radio-button>
          <el-radio-button value="c">C</el-radio-button>
        </el-radio-group>
      </div>

      <div class="row">
        <span class="row__label">Checkbox / Switch</span>
        <el-checkbox-group v-model="form.hobbies">
          <el-checkbox value="read">阅读</el-checkbox>
          <el-checkbox value="code">编码</el-checkbox>
        </el-checkbox-group>
        <el-checkbox-group v-model="form.tags">
          <el-checkbox-button value="t1">标签一</el-checkbox-button>
          <el-checkbox-button value="t2">标签二</el-checkbox-button>
        </el-checkbox-group>
        <el-switch v-model="form.enabled" active-text="启用" />
      </div>

      <div class="row">
        <span class="row__label">Segmented / Link</span>
        <el-segmented v-model="form.size" :options="['小', '中', '大']" />
        <el-link type="primary">primary link</el-link>
        <el-link type="danger" :underline="false">danger link（无下划线）</el-link>
      </div>

      <p class="panel__hint">
        多选 Select 的选中标签底色应为 <code>--el-color-primary-light-9</code>、描边为
        <code>light-8</code>；radio-button / checkbox-button 选中态用主色； <code>el-link</code> 的
        danger 型应为 <code>#dc2626</code>。<br />
        InputNumber 的 ± 按钮圆角<strong>比 base 小 2px</strong>（8px 下即 6px）：它俩是相对输入框
        边框内缩 1px 的独立定位元素，圆角若直接跟 base 走，角上会露出一道白缝 —— 详见 baseTheme.scss
        §3.1 的注释。
      </p>

      <h4 class="case__sub">表单校验（验证 --el-color-error 是否真的被吃到）</h4>
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="88px"
        style="max-width: 460px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="本页加载时会自动触发一次校验" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" placeholder="请选择" style="width: 100%">
            <el-option label="管理员" value="admin" />
            <el-option label="普通用户" value="user" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="submitForm">触发校验</el-button>
          <el-button @click="resetForm">重置</el-button>
        </el-form-item>
      </el-form>

      <p class="panel__hint">
        错误提示文字应为 <code>#dc2626</code>。若显示为 element 默认的 <code>#f56c6c</code>， 说明
        <code>--el-color-error</code> 那套没覆盖上（这是最容易漏的一项）。
        本页加载时会自动触发一次校验，所以不用手点就能看到错误态的配色。
      </p>

      <h4 class="case__sub">上传、穿梭框与树</h4>

      <div class="row">
        <span class="row__label">Upload</span>
        <!-- 不放大图标：项目没装 @element-plus/icons-vue（用的是 @lucide/vue），
             图标组件在这页解析不了。演示的是描边/底色/悬停态，有没有图标不影响。 -->
        <el-upload
          drag
          action="#"
          :auto-upload="false"
          :show-file-list="true"
          :file-list="FILE_LIST"
          style="width: 360px"
        >
          <div class="el-upload__text">拖文件到这里，或<em>点击选择</em></div>
          <template #tip>
            <div class="el-upload__tip">仅演示样式，不真正上传（auto-upload=false）</div>
          </template>
        </el-upload>
      </div>

      <div class="row" style="align-items: flex-start">
        <span class="row__label">Transfer</span>
        <el-transfer v-model="form.assigned" :data="TRANSFER_DATA" :titles="['待选', '已选']" />
      </div>

      <div class="row" style="align-items: flex-start">
        <span class="row__label">Tree</span>
        <el-tree
          :data="DEPTS"
          show-checkbox
          default-expand-all
          node-key="value"
          :default-checked-keys="['fe']"
          class="tree-box"
        />
      </div>

      <div class="row">
        <span class="row__label">CheckTag</span>
        <el-check-tag :checked="checkedTag" @change="checkedTag = !checkedTag">
          可选中的标签
        </el-check-tag>
        <el-check-tag checked type="primary">选中态（主色）</el-check-tag>
        <el-check-tag :checked="false">未选中态</el-check-tag>
      </div>

      <p class="panel__hint">
        Upload 的拖拽框描边应为 <code>--el-border-color</code>、悬停变主色； Transfer 的表头底色用
        <code>--el-fill-color-light</code>，勾选框为主色； Tree 选中/勾选节点为主色，悬停行底色是
        <code>--el-fill-color-light</code>。
      </p>
    </el-card>

    <!-- ==================== 3. 数据展示 / 导航 / 反馈 ==================== -->
    <el-card class="panel" shadow="never" header="数据展示、导航与反馈浮层">
      <div class="row">
        <span class="row__label">Tag</span>
        <el-tag>default</el-tag>
        <el-tag type="primary">primary</el-tag>
        <el-tag type="success">success</el-tag>
        <el-tag type="warning">warning</el-tag>
        <el-tag type="danger">danger</el-tag>
        <el-tag type="info">info</el-tag>
        <el-tag type="primary" effect="dark">dark</el-tag>
        <el-tag type="primary" round>round</el-tag>
      </div>

      <div class="row">
        <span class="row__label">Badge / Avatar</span>
        <el-badge :value="12" type="primary">
          <el-button>评论</el-button>
        </el-badge>
        <el-badge :value="3" type="danger">
          <el-button>待办</el-button>
        </el-badge>
        <el-avatar :size="32">张</el-avatar>
        <el-avatar :size="32" src="https://element-plus.org/images/element-plus-logo-small.svg" />
        <el-avatar-group :max="2">
          <el-avatar :size="32">甲</el-avatar>
          <el-avatar :size="32">乙</el-avatar>
          <el-avatar :size="32">丙</el-avatar>
        </el-avatar-group>
      </div>

      <el-alert
        title="success（浅色底应为 --el-color-success-light-9）"
        type="success"
        show-icon
        class="mb-8"
      />
      <el-alert
        title="warning（带 description：尺寸应与上下两条一致）"
        type="warning"
        description="描述正文与标题同色系是 element-plus 的既定样式；但尺寸不该被放大 —— 见 baseTheme.scss §3.1"
        show-icon
        class="mb-8"
      />
      <el-alert title="error（验证 error 是否也成套覆盖）" type="error" show-icon class="mb-8" />
      <el-alert
        title="info（验证 ElMessage 同源的 info 色阶）"
        type="info"
        show-icon
        class="mb-8"
      />

      <div class="row" style="margin-top: 14px">
        <span class="row__label">Progress / Steps</span>
        <div style="width: 220px">
          <el-progress :percentage="70" />
        </div>
        <el-progress type="circle" :percentage="42" :width="64" />
      </div>

      <el-steps :active="1" align-center class="mb-16">
        <el-step title="提交申请" description="2025-01-06" />
        <el-step title="部门审核" description="进行中" />
        <el-step title="完成" />
      </el-steps>

      <div class="row">
        <span class="row__label">Descriptions</span>
      </div>
      <el-descriptions :column="3" border size="small">
        <el-descriptions-item label="姓名">张三</el-descriptions-item>
        <el-descriptions-item label="部门">研发中心</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag type="success" size="small">已通过</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="入职日期">2024-03-11</el-descriptions-item>
        <el-descriptions-item label="工号">A1024</el-descriptions-item>
        <el-descriptions-item label="备注">—</el-descriptions-item>
      </el-descriptions>

      <el-table :data="tableRows" stripe size="small" style="margin-top: 16px">
        <el-table-column prop="name" label="姓名" width="140" />
        <el-table-column prop="dept" label="部门" width="180" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.tagType" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="date" label="入职日期" />
      </el-table>

      <p class="panel__hint">
        表头背景应为 <code>#f5f7fa</code>（浅灰，不是纯白）。斑马纹应为
        <code>#fafbfc</code> 且必须比表头更浅 —— 若看到斑马纹比表头还深，说明
        <code>--el-fill-color-lighter</code>
        被误覆盖了。
      </p>

      <div class="pager">
        <el-pagination
          v-model:current-page="page.current"
          v-model:page-size="page.size"
          :total="86"
          layout="total, prev, pager, next"
        />
      </div>

      <h4 class="case__sub">导航（Tabs / Menu / Breadcrumb）</h4>

      <el-breadcrumb separator="/" class="mb-12">
        <el-breadcrumb-item>首页</el-breadcrumb-item>
        <el-breadcrumb-item>系统管理</el-breadcrumb-item>
        <el-breadcrumb-item>用户列表</el-breadcrumb-item>
      </el-breadcrumb>

      <el-tabs v-model="activeTab">
        <el-tab-pane label="基本信息" name="basic">
          Tabs 激活项文字应为主色 <code>#2563eb</code>。
        </el-tab-pane>
        <el-tab-pane label="审核记录" name="log">
          激活条与文字都吃 <code>--el-color-primary</code>。
        </el-tab-pane>
        <el-tab-pane label="附件" name="file">
          若呈现 element 默认的 <code>#409eff</code>，说明主题没生效。
        </el-tab-pane>
      </el-tabs>

      <el-menu :default-active="activeMenu" mode="horizontal" class="mb-12">
        <el-menu-item index="1">工作台</el-menu-item>
        <el-menu-item index="2">待办</el-menu-item>
        <el-menu-item index="3">设置</el-menu-item>
      </el-menu>

      <el-menu :default-active="activeMenu" class="menu-v">
        <el-menu-item index="1">侧栏激活项</el-menu-item>
        <el-menu-item index="2">侧栏普通项</el-menu-item>
        <el-sub-menu index="3">
          <template #title>分组菜单</template>
          <el-menu-item index="3-1">子项一</el-menu-item>
          <el-menu-item index="3-2">子项二</el-menu-item>
        </el-sub-menu>
      </el-menu>

      <p class="panel__hint">
        激活项文字应为主色，悬停底色应是 <code>--el-color-primary-light-9</code> 而不是默认的浅蓝。
        侧栏（vertical menu）是后台最常看的区域，配色不对一眼就能看出来。 Breadcrumb
        的当前层级是普通文本色，分隔符是 <code>--el-text-color-placeholder</code>。
      </p>

      <h4 class="case__sub">浮层与反馈（验证 AutoImport 链路与 Teleport）</h4>

      <div class="row">
        <span class="row__label">弹层</span>
        <el-button type="primary" @click="dialogVisible = true">打开 Dialog</el-button>
        <el-button @click="drawerVisible = true">打开 Drawer</el-button>
        <el-tooltip content="这是 Tooltip 的深色气泡" placement="top">
          <el-button>悬停 Tooltip</el-button>
        </el-tooltip>
        <el-popover placement="top" title="Popover 标题" :width="240" trigger="click">
          <template #reference>
            <el-button>点开 Popover</el-button>
          </template>
          <p style="margin: 0">Popover 气泡圆角也应为 8px，与 Tooltip、Select 下拉一致。</p>
        </el-popover>
        <el-popconfirm title="确认执行该操作？" @confirm="showMessage">
          <template #reference>
            <el-button>Popconfirm</el-button>
          </template>
        </el-popconfirm>
        <el-dropdown @command="onDropdown">
          <el-button>Dropdown</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="a">查看详情</el-dropdown-item>
              <el-dropdown-item command="b">导出</el-dropdown-item>
              <el-dropdown-item command="c" divided>删除</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>

      <div class="row">
        <span class="row__label">函数式 API</span>
        <el-button type="success" @click="showMessage">ElMessage.success</el-button>
        <el-button type="warning" @click="showMessageBox">ElMessageBox.confirm</el-button>
        <el-button type="primary" @click="showNotification">ElNotification</el-button>
      </div>

      <div class="row">
        <span class="row__label">v-loading</span>
        <el-button @click="toggleLoading">切换 loading 遮罩</el-button>
      </div>

      <div v-loading="loading" class="loading-box">加载区域（点上面的按钮切换遮罩）</div>

      <p class="panel__hint">
        ElMessage / ElMessageBox / ElNotification 若「能弹出但完全没有样式」，说明
        unplugin-auto-import 那条链路没起作用（函数式 API 的样式 side-effect 没被注入）。 这类弹层是
        Teleport 到 <code>body</code> 的，能正常继承 <code>:root:root</code> 上的变量
        就说明加载顺序没问题。<br />
        浮层圆角（Tooltip / Select 下拉 / Popover / Dropdown）都应是 <code>8px</code>： element-plus
        在 <code>.el-popper</code> 与 <code>.el-popover.el-popper</code> 上分别硬编码了
        圆角变量，两处都得单独覆盖，见 baseTheme.scss §3.1。
      </p>

      <h4 class="case__sub">空态与占位</h4>

      <div class="grid-2 mb-16">
        <el-empty description="暂无数据" :image-size="72" />
        <div>
          <el-skeleton :rows="3" animated />
        </div>
      </div>

      <el-result icon="success" title="操作成功" sub-title="结果页的主色与图标色同样来自主题" />

      <el-dialog
        v-model="dialogVisible"
        title="Dialog（已 Teleport 到 body）"
        width="420"
        append-to-body
      >
        <p>
          本弹窗渲染在 <code>body</code> 下，仍能继承 <code>:root:root</code> 上的 CSS 变量 ——
          边框色 <code>#e5e7eb</code>、主色按钮 <code>#2563eb</code>、圆角 8px 都应正常。
        </p>
        <template #footer>
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="dialogVisible = false">确定</el-button>
        </template>
      </el-dialog>

      <el-drawer v-model="drawerVisible" title="Drawer（四方向都可，这里用默认 rtl）" size="320px">
        <p>抽屉圆角为 0（贴着屏幕边），但底色、边框、按钮主色都应跟随主题。</p>
        <template #footer>
          <el-button @click="drawerVisible = false">关闭</el-button>
        </template>
      </el-drawer>
    </el-card>

    <!-- ==================== 4. 布局 / 折叠 / 图片 / 时间线 / 统计 ==================== -->
    <el-card class="panel" shadow="never" header="布局、折叠、图片、时间线与统计">
      <div class="row" style="align-items: flex-start">
        <span class="row__label">Row / Col 栅格</span>
        <div style="flex: 1">
          <el-row :gutter="12" class="mb-8">
            <el-col :span="8"><div class="grid-cell">span 8</div></el-col>
            <el-col :span="8"><div class="grid-cell">span 8</div></el-col>
            <el-col :span="8"><div class="grid-cell">span 8</div></el-col>
          </el-row>
          <el-row :gutter="12" class="mb-8">
            <el-col :span="6"><div class="grid-cell">6</div></el-col>
            <el-col :span="6" :offset="6"><div class="grid-cell">6（offset 6）</div></el-col>
            <el-col :span="6"><div class="grid-cell">6</div></el-col>
          </el-row>
        </div>
      </div>

      <div class="row">
        <span class="row__label">Space</span>
        <el-space wrap :size="12">
          <el-button>按钮一</el-button>
          <el-button>按钮二</el-button>
          <el-tag>标签</el-tag>
          <span>普通文本</span>
        </el-space>
      </div>

      <div class="row" style="align-items: flex-start">
        <span class="row__label">Divider</span>
        <div style="flex: 1">
          <div>上方内容</div>
          <el-divider />
          <div>下方内容</div>
          <el-divider content-position="left">带文字的分隔线</el-divider>
          <el-space :size="16">
            <span>左</span>
            <el-divider direction="vertical" />
            <span>中</span>
            <el-divider direction="vertical" />
            <span>右</span>
          </el-space>
        </div>
      </div>

      <div class="row">
        <span class="row__label">Scrollbar</span>
        <el-scrollbar height="120px" class="scroll-box">
          <div v-for="i in 8" :key="i" class="scroll-box__item">滚动内容第 {{ i }} 行</div>
        </el-scrollbar>
      </div>

      <div class="row" style="align-items: flex-start">
        <span class="row__label">Collapse</span>
        <el-collapse v-model="activeCollapse" class="collapse-box">
          <el-collapse-item title="第一项：主题色怎么改" name="1">
            改 <code>baseTheme.scss</code> §1 的 SCSS 变量，本页会立刻跟着变。
          </el-collapse-item>
          <el-collapse-item title="第二项：为什么色阶要成套改" name="2">
            因为 CSS 变量没有派生能力，<code>--el-color-primary</code> 不会自动带动
            light-3/5/7/8/9。
          </el-collapse-item>
          <el-collapse-item title="第三项：哪些圆角是刻意不跟随 base 的" name="3">
            Tag <code>4px</code>、Pagination <code>2px</code>、Slider <code>3px</code>。
          </el-collapse-item>
        </el-collapse>
      </div>

      <div class="row" style="align-items: flex-start">
        <span class="row__label">Image</span>
        <el-image
          :src="IMG"
          :preview-src-list="[IMG]"
          fit="cover"
          style="width: 200px; height: 120px"
          class="image-box"
        />
        <el-image :src="IMG" fit="contain" style="width: 120px; height: 120px" />
        <p class="panel__hint" style="margin: 0">
          点大图可预览（遮罩 + 工具栏）；图片本身是内联 SVG，不依赖网络。
        </p>
      </div>

      <div class="row" style="align-items: flex-start">
        <span class="row__label">Timeline</span>
        <el-timeline class="timeline-box">
          <el-timeline-item timestamp="2025-01-06" type="primary">
            提交申请（主色节点）
          </el-timeline-item>
          <el-timeline-item timestamp="2025-01-07" type="warning">
            部门审核中（warning 节点）
          </el-timeline-item>
          <el-timeline-item timestamp="2025-01-09" type="success">
            已通过（success 节点）
          </el-timeline-item>
          <el-timeline-item timestamp="2025-01-10" type="danger" :hollow="true">
            已驳回（空心节点）
          </el-timeline-item>
        </el-timeline>
      </div>

      <div class="row">
        <span class="row__label">Statistic</span>
        <el-statistic title="待办数量" :value="128" />
        <el-statistic title="完成率" :value="92.5" suffix="%" />
        <el-statistic :value="1024" prefix="¥" />
        <el-statistic title="今日新增" :value="36">
          <template #suffix>
            <el-tag type="success" size="small">+12%</el-tag>
          </template>
        </el-statistic>
      </div>

      <p class="panel__hint">
        这几组主要看主色与语义色的渗透：栅格本身无颜色；<code>el-divider</code> 用
        <code>--el-border-color</code>；<code>el-collapse</code> 激活项标题是主色、内容底色是
        <code>--el-fill-color-light</code>；<code>el-timeline</code> 的节点色直接取
        <code>--el-color-{type}</code>，能一次看清六个语义色是否都覆盖到；
        <code>el-statistic</code> 的数值色是 <code>--el-text-color-primary</code>，前缀/后缀跟着走。
      </p>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'

/* ============================================================
 * 1. 调色板
 * ========================================================== */

const TYPES = [
  { key: 'primary', label: 'primary 主色' },
  { key: 'success', label: 'success 成功' },
  { key: 'warning', label: 'warning 警告' },
  { key: 'danger', label: 'danger 危险' },
  { key: 'error', label: 'error 错误' },
  { key: 'info', label: 'info 信息' },
]

// 顺序按深浅排，方便一眼看出色阶是否成套、递进是否均匀
const STEPS = ['-dark-2', '', '-light-3', '-light-5', '-light-7', '-light-8', '-light-9']

/* ============================================================
 * 2. 基础控件 / 表单 / 上传
 * ========================================================== */

const ROLES = [
  { label: '管理员', value: 'admin' },
  { label: '普通用户', value: 'user' },
  { label: '审计员', value: 'auditor' },
]

const CITIES = [
  {
    value: 'zj',
    label: '浙江',
    children: [
      { value: 'hz', label: '杭州' },
      { value: 'nb', label: '宁波' },
    ],
  },
  {
    value: 'js',
    label: '江苏',
    children: [{ value: 'nj', label: '南京' }],
  },
]

const DEPTS = [
  {
    value: 'rd',
    label: '研发中心',
    children: [
      { value: 'fe', label: '前端组' },
      { value: 'be', label: '后端组' },
    ],
  },
  { value: 'mk', label: '市场部' },
]

const TRANSFER_DATA = Array.from({ length: 6 }, (_, i) => ({
  key: i,
  label: `备选项 ${i + 1}`,
}))

const FILE_LIST = [{ name: '示例文件.xlsx', url: '#' }]

const formRef = ref()
const checkedTag = ref(false)

const form = reactive({
  username: '',
  memo: '',
  role: '',
  roles: [],
  date: '',
  range: '',
  time: '',
  city: '',
  dept: '',
  count: 3,
  percent: 40,
  score: 3,
  color: '#2563eb',
  gender: 'male',
  level: 'a',
  hobbies: ['code'],
  tags: ['t1'],
  enabled: true,
  size: '中',
  assigned: [0, 1],
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
}

const submitForm = () => formRef.value?.validate().catch(() => {})
const resetForm = () => formRef.value?.resetFields()

onMounted(async () => {
  // 自动校验一次：错误态的配色（红字 + 红描边）是这个分组要展示的重点，
  // 不想让用户必须先点一次「触发校验」才看得到。校验失败是预期内的，吞掉 rejection。
  await formRef.value?.validate().catch(() => {})
})

/* ============================================================
 * 3. 数据展示 / 导航 / 反馈
 * ========================================================== */

const tableRows = [
  { name: '张三', dept: '研发中心', status: '已通过', tagType: 'success', date: '2024-03-11' },
  { name: '李四', dept: '市场部', status: '审核中', tagType: 'warning', date: '2024-07-02' },
  { name: '王五', dept: '财务部', status: '已驳回', tagType: 'danger', date: '2024-09-18' },
  { name: '赵六', dept: '运维部', status: '待处理', tagType: 'info', date: '2025-01-06' },
]

const page = reactive({ current: 1, size: 10 })
const dialogVisible = ref(false)
const drawerVisible = ref(false)
const loading = ref(false)

// 让激活态静态存在，不用先做交互就能看到激活配色
const activeTab = ref('basic')
const activeMenu = ref('1')

const showMessage = () => ElMessage.success('主题主色 #2563eb，弹条应有图标、边框与阴影')
const showMessageBox = () =>
  ElMessageBox.confirm('这是 ElMessageBox，确认它是否带完整样式？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).catch(() => {})
const showNotification = () =>
  ElNotification({
    title: 'ElNotification',
    message: '通知弹层的圆角、边框、图标色是否正常？',
    type: 'info',
  })
const onDropdown = (cmd) => ElMessage.info(`选中：${cmd}`)

const toggleLoading = () => {
  loading.value = true
  setTimeout(() => (loading.value = false), 1500)
}

/* ============================================================
 * 4. 布局 / 折叠 / 图片 / 时间线 / 统计
 * ========================================================== */

const activeCollapse = ref(['1'])

// 内联 SVG，避免依赖网络图片
const IMG =
  'data:image/svg+xml;charset=utf8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="240"%3E%3Crect width="400" height="240" fill="%232563eb"/%3E%3Ctext x="200" y="128" fill="%23ffffff" font-size="28" text-anchor="middle"%3E400x240%3C/text%3E%3C/svg%3E'
</script>

<style lang="scss" scoped>
.theme-check {
  min-height: 100vh;
  padding: 16px;
  background: var(--admin-page-bg, #f5f7fa);

  // 页面里所有内联代码统一成小块样式（hint 段落、折叠面板正文、tab 面板里都用得上）
  code {
    padding: 1px 5px;
    margin: 0 2px;
    font-size: 12px;
    color: var(--admin-text-primary, #1f2937);
    // 用主色 light-9，换配色时跟着走
    background: var(--el-color-primary-light-9, #eef3fe);
    border-radius: 4px;
  }

  .panel {
    margin-bottom: 16px;
    // 刻意不写 border-radius：圆角完全交给主题的 --el-card-border-radius。
    // 这里若自己补上 8px，主题失效时也看不出来 —— 本页卡片原先停在 4px
    // 却一直没被发现，就是这个原因。

    &__title {
      font-size: 15px;
      font-weight: 600;
    }

    &__hint {
      margin: 12px 0 0;
      font-size: 12px;
      line-height: 1.7;
      color: var(--admin-text-secondary, #6b7280);
    }
  }

  // 用例内部的一行演示：左侧固定宽标签 + 右侧控件
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 14px;

    &:last-child {
      margin-bottom: 0;
    }

    &__label {
      display: inline-block;
      width: 128px;
      flex-shrink: 0;
      font-size: 13px;
      color: var(--admin-text-secondary, #6b7280);
    }
  }

  // 用例内部的二级标题
  .case__sub {
    margin: 20px 0 12px;
    font-size: 14px;
    font-weight: 600;
    color: var(--admin-text-primary, #1f2937);
  }

  .pager {
    display: flex;
    justify-content: flex-end;
    margin-top: 14px;
  }

  .loading-box {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100px;
    font-size: 13px;
    color: var(--admin-text-secondary, #6b7280);
    background: #fff;
    border: 1px dashed var(--admin-border-base, #e5e7eb);
    border-radius: var(--el-border-radius-base, 8px);
  }

  /* ---- 1. 调色板 ---- */
  .swatch-row {
    display: flex;
    align-items: center;
    margin-bottom: 8px;

    &__label {
      width: 128px;
      flex-shrink: 0;
      font-size: 13px;
      color: var(--admin-text-secondary, #6b7280);
    }

    &__list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    &__item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }

    &__chip {
      display: block;
      width: 76px;
      height: 40px;
      border: 1px solid var(--admin-border-base, #e5e7eb);
      border-radius: 6px;
    }

    &__name {
      font-size: 11px;
      color: var(--admin-text-secondary, #6b7280);
    }
  }

  .radius-box {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 76px;
    height: 40px;
    font-size: 12px;
    color: var(--admin-text-regular, #4b5563);
    background: #fff;
    border: 1px solid var(--admin-border-base, #e5e7eb);
  }

  /* ---- 2. 基础控件 ---- */
  .tree-box {
    width: 240px;
    padding: 4px 0;
    border: 1px solid var(--admin-border-base, #e5e7eb);
    border-radius: var(--el-border-radius-base, 8px);
  }

  /* ---- 3. 数据展示 ---- */
  .menu-v {
    width: 220px;
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    align-items: center;
  }

  /* ---- 4. 布局 ---- */
  .grid-cell {
    padding: 8px 0;
    font-size: 12px;
    color: var(--admin-text-regular, #4b5563);
    text-align: center;
    background: var(--el-color-primary-light-9, #eef3fe);
    border: 1px solid var(--el-color-primary-light-7, #c3d4fa);
    border-radius: var(--el-border-radius-small, 6px);
  }

  .scroll-box {
    width: 320px;
    border: 1px solid var(--admin-border-base, #e5e7eb);
    border-radius: var(--el-border-radius-base, 8px);

    &__item {
      padding: 8px 12px;
      font-size: 13px;
      border-bottom: 1px solid var(--admin-border-lighter, #f0f2f5);
    }
  }

  .collapse-box {
    max-width: 520px;
  }

  .image-box {
    border-radius: var(--el-border-radius-base, 8px);
    overflow: hidden;
  }

  .timeline-box {
    max-width: 420px;
  }

  /* ---- 通用小工具类（原来是 layout.scss 的一部分） ---- */
  .mb-8 {
    margin-bottom: 8px;
  }

  .mb-12 {
    margin-bottom: 12px;
  }

  .mb-16 {
    margin-bottom: 16px;
  }
}
</style>
