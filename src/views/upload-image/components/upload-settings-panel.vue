<script setup lang="ts">
import type { UserSettingsModel } from '@/common/model'
import type { RepositoryIdentity } from '@/common/model/github-connection'
import { computed } from 'vue'
import SettingsSyncFeedback from '@/components/settings-sync-feedback.vue'
import { formatFileBytes } from '@/utils/file-utils'

const props = defineProps<{
  settings: UserSettingsModel
  target: RepositoryIdentity | null
  directory: string
  displayPath: string
  pendingCount: number
  pendingBytes: number | null
  uploadedCount: number
  hasItems: boolean
  busy: boolean
  processing: boolean
  canUpload: boolean
  shortcut: string
}>()
defineEmits<{
  directory: []
  reset: []
  upload: []
}>()
const pendingSize = computed(() => formatFileBytes(props.pendingBytes))
</script>

<template>
  <aside class="upload-settings-panel">
    <h2>{{ $t('upload_workspace.settings') }}</h2>
    <p class="private-note">
      {{ $t('upload_workspace.private_note') }}
    </p>
    <p v-if="pendingCount" class="queue-summary" role="status">
      {{ $t('upload_workspace.pending_summary', { count: pendingCount, size: pendingSize }) }}
    </p>
    <p v-else-if="uploadedCount" class="queue-summary" role="status">
      {{ $t('upload_workspace.uploaded_summary', { count: uploadedCount }) }}
    </p>
    <div class="workspace-actions">
      <el-button type="warning" plain :disabled="busy || !hasItems" @click="$emit('reset')">
        {{ $t('reset') }} ({{ shortcut }} + A)
      </el-button>
      <el-button type="primary" :disabled="!canUpload" :loading="busy" @click="$emit('upload')">
        {{ $t('upload') }} ({{ shortcut }} + S)
      </el-button>
    </div>
    <p v-if="processing" class="processing-note" role="status">
      {{ $t('upload_workspace.processing') }}
    </p>
    <SettingsSyncFeedback />
  </aside>
</template>

<style scoped lang="stylus">
.upload-settings-panel {
  box-sizing border-box
  min-width 0
  padding 24px
  color var(--picx-color-text)
  background var(--picx-color-surface)
  border-radius var(--picx-radius-card)
  font-size 14px

  h2 {
    margin 0 0 12px
    font-size 20px
    line-height 1.5
  }

  .queue-summary {
    margin 12px 0 0
    color var(--picx-color-text)
    font-weight 500
    line-height 1.6
  }

  .private-note, .processing-note {
    color var(--picx-color-text-muted)
    line-height 1.6
  }

  .workspace-actions {
    display grid
    gap 10px
    margin-top 12px

    .el-button {
      gap 8px
      height auto
      min-height 44px
      margin-left 0
      border-radius 10px
    }
  }

  @media (max-width 767px) {
    padding 20px 16px
  }
}
</style>
