import { MoreHorizontal, Search, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { selectRoutineGroups, useWorkbenchStore } from '@/store/workbenchStore'
import type { InspirationItem, RoutineGroup } from '@/types'

function imageUrl(prompt: string) {
  return `https://copilot-cn.bytedance.net/api/ide/v1/text_to_image?prompt=${encodeURIComponent(prompt)}&image_size=portrait_4_3`
}

function favoriteTime(seed: number | undefined) {
  const day = String(24 - ((seed ?? 1) % 18)).padStart(2, '0')
  const hour = String(16 + ((seed ?? 1) % 7)).padStart(2, '0')
  const minute = String(20 + ((seed ?? 1) % 37)).padStart(2, '0')
  const second = String(10 + ((seed ?? 1) % 49)).padStart(2, '0')
  return `2026-06-${day} ${hour}:${minute}:${second} 收藏`
}

export function FavoritesDrawer() {
  const open = useWorkbenchStore((state) => state.favoritesPanelOpen)
  const contentType = useWorkbenchStore((state) => state.filters.contentType)
  const filters = useWorkbenchStore((state) => state.filters)
  const items = useWorkbenchStore((state) => state.items)
  const closeFavoritesPanel = useWorkbenchStore((state) => state.closeFavoritesPanel)
  const toggleLike = useWorkbenchStore((state) => state.toggleLike)
  const openDetail = useWorkbenchStore((state) => state.openDetail)
  const openGeneratedVideo = useWorkbenchStore((state) => state.openGeneratedVideo)
  const [keyword, setKeyword] = useState('')
  const isRoutineMode = contentType === 'routine'

  const routineGroups = useMemo(() => {
    const groups = selectRoutineGroups(items, { ...filters, keyword: '', favoritesOnly: true, sort: 'latest' })
    return groups
      .filter((group) => matchesGroup(group, keyword))
      .sort((a, b) => (a.coverItem.rank ?? 999) - (b.coverItem.rank ?? 999))
  }, [filters, items, keyword])

  const materialItems = useMemo(
    () =>
      items
        .filter((item) => item.liked)
        .filter((item) => matchesItem(item, keyword))
        .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)),
    [items, keyword],
  )

  if (!open) return null

  const title = isRoutineMode ? '热门套路' : '热门素材'
  const empty = isRoutineMode ? routineGroups.length === 0 : materialItems.length === 0

  return (
    <div className="fixed inset-0 z-40 bg-[#07040f]/58 backdrop-blur-[6px]">
      <aside className="absolute bottom-0 right-0 top-0 flex w-[56vw] min-w-[720px] max-w-[980px] flex-col border-l border-white/10 bg-[#21182c]/98 px-7 py-6 shadow-[-28px_0_90px_rgba(0,0,0,0.42)]">
        <header className="mb-5 flex items-center justify-between">
          <h2 className="text-2xl font-black text-white">我的收藏</h2>
          <button className="detail-icon-button" onClick={closeFavoritesPanel} aria-label="关闭我的收藏">
            <X size={18} />
          </button>
        </header>

        <div className="mb-5 flex items-center gap-8">
          <span className="text-lg font-bold text-[#8f86a7]">AI灵感广场</span>
          <span className="relative text-lg font-black text-white">
            {title}
            <i className="absolute -bottom-3 left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-[#7657ff]" />
          </span>
        </div>

        <div className="mb-5 flex items-center justify-between gap-4">
          <label className="flex h-10 w-[330px] items-center rounded-xl bg-[#120d1d] px-3 text-[#786f91]">
            <Search size={16} />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              className="ml-2 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#786f91]"
              placeholder="请输入关键词查找灵感方案"
            />
          </label>
          <button className="flex items-center gap-1 text-sm font-bold text-[#c8c0d6]">
            投放受众
            <span className="text-[#8f86a7]">⌄</span>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {empty ? (
            <div className="rounded-2xl border border-white/8 bg-white/[0.04] p-10 text-center text-[#bfb7d2]">
              暂无收藏内容
            </div>
          ) : isRoutineMode ? (
            <div className="space-y-4">
              {routineGroups.map((group) => (
                <RoutineFavoriteRow
                  key={group.routineName}
                  group={group}
                  onDelete={() => group.items.filter((item) => item.liked).forEach((item) => toggleLike(item.id))}
                  onOpen={() => {
                    closeFavoritesPanel()
                    openDetail(group.coverItem.id)
                  }}
                  onGenerate={() => {
                    closeFavoritesPanel()
                    openGeneratedVideo(group.coverItem.id)
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {materialItems.map((item) => (
                <MaterialFavoriteRow
                  key={item.id}
                  item={item}
                  onDelete={() => toggleLike(item.id)}
                  onOpen={() => {
                    closeFavoritesPanel()
                    openDetail(item.id)
                  }}
                  onGenerate={() => {
                    closeFavoritesPanel()
                    openGeneratedVideo(item.id)
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}

function RoutineFavoriteRow({
  group,
  onDelete,
  onOpen,
  onGenerate,
}: {
  group: RoutineGroup
  onDelete: () => void
  onOpen: () => void
  onGenerate: () => void
}) {
  const cover = group.coverItem

  return (
    <article className="relative grid min-h-[156px] grid-cols-[104px_1fr] gap-4 rounded-2xl bg-[#332744] p-3 transition hover:bg-[#3a2d4e]">
      <FavoriteCover item={cover} />
      <div className="min-w-0 pb-8 pr-14">
        <h3 className="line-clamp-2 text-base font-black leading-6 text-white">{group.secondaryRoutineName ?? group.routineName}</h3>
        <div className="mt-2 text-xs text-[#a99fba]">素材数 {group.materialCount} · 热度 {group.heat}</div>
        <div className="absolute bottom-4 left-[124px] flex items-center gap-4 text-xs font-bold text-[#d6cfdf]">
          <button className="hover:text-white" onClick={onGenerate}>参考套路成片</button>
          <button className="hover:text-white" onClick={onOpen}>查看套路</button>
        </div>
        <div className="absolute bottom-4 right-5 text-xs text-[#81788e]">{favoriteTime(cover.rank)}</div>
      </div>
      <button
        className="absolute right-4 top-4 flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#bdb5cf] hover:bg-white/8 hover:text-white"
        onClick={onDelete}
      >
        <Trash2 size={13} />
        删除
      </button>
    </article>
  )
}

function MaterialFavoriteRow({
  item,
  onDelete,
  onOpen,
  onGenerate,
}: {
  item: InspirationItem
  onDelete: () => void
  onOpen: () => void
  onGenerate: () => void
}) {
  return (
    <article className="relative grid min-h-[156px] grid-cols-[104px_1fr] gap-4 rounded-2xl bg-[#332744] p-3 transition hover:bg-[#3a2d4e]">
      <FavoriteCover item={item} />
      <div className="min-w-0 pb-8 pr-14">
        <h3 className="line-clamp-2 text-base font-black leading-6 text-white">{item.materialName ? `视频名称：${item.materialName}` : item.title}</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {[item.audience, item.videoType, item.source].map((tag) => (
            <span key={tag} className="rounded-lg bg-white/8 px-2 py-1 text-xs font-bold text-[#bfb7d2]">{tag}</span>
          ))}
        </div>
        <div className="absolute bottom-4 left-[124px] flex items-center gap-4 text-xs font-bold text-[#d6cfdf]">
          <button className="hover:text-white" onClick={onGenerate}>去生成脚本</button>
          <button className="hover:text-white" onClick={onOpen}>查看灵感</button>
        </div>
        <div className="absolute bottom-4 right-5 text-xs text-[#81788e]">{favoriteTime(item.rank)}</div>
      </div>
      <button className="absolute right-4 top-4 text-[#d7d0e3] hover:text-white" onClick={onDelete} aria-label="删除收藏">
        <MoreHorizontal size={18} />
      </button>
    </article>
  )
}

function FavoriteCover({ item }: { item: InspirationItem }) {
  const src = item.videoSrc ?? item.detailVideoSrc
  return src ? (
    <video src={src} className="h-[132px] w-[92px] rounded-xl object-cover" muted playsInline preload="metadata" />
  ) : (
    <img src={imageUrl(item.imagePrompt)} alt={item.title} className="h-[132px] w-[92px] rounded-xl object-cover" />
  )
}

function matchesGroup(group: RoutineGroup, keyword: string) {
  const query = keyword.trim().toLowerCase()
  if (!query) return true
  return [group.routineName, group.secondaryRoutineName, group.tertiaryRoutineName].some((value) => value?.toLowerCase().includes(query))
}

function matchesItem(item: InspirationItem, keyword: string) {
  const query = keyword.trim().toLowerCase()
  if (!query) return true
  return [item.title, item.materialName, item.audience, item.secondaryRoutineName, item.tertiaryRoutineName].some((value) => value?.toLowerCase().includes(query))
}
