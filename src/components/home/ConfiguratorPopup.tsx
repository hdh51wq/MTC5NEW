"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/lib/i18n/routing";
import GhostButton from "@/components/common/GhostButton";
import ModalPortal from "@/components/common/ModalPortal";
import { CASCADE_ITEM_VARIANTS, CASCADE_PANEL_VARIANTS, CASCADE_TRANSITION } from "@/lib/motion";
import {
  configuratorPopupCopy,
  configuratorRooms,
  type ConfiguratorRoom,
  type ConfiguratorRoomId,
} from "@/data/configuratorRooms";
import {
  kitchenScenes,
  kitchenScenesCopy,
  type KitchenScene,
  type KitchenSceneId,
} from "@/data/kitchenScenes";
import {
  tablesScenes,
  tablesScenesCopy,
  type TablesScene,
  type TablesSceneId,
} from "@/data/tablesScenes";
import {
  bathroomScenes,
  bathroomScenesCopy,
  type BathroomScene,
  type BathroomSceneId,
} from "@/data/bathroomScenes";
import type { Locale } from "@/types/content";
import { localized } from "@/types/content";

const POPUP_TRANSITION = { duration: 0.28, ease: [0.4, 0, 0.2, 1] as const };
const POPUP_OVERLAY_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function BackIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

function RoomCard({
  room,
  locale,
  visualizeLabel,
  onSelect,
}: {
  room: ConfiguratorRoom;
  locale: Locale;
  visualizeLabel: string;
  onSelect: (id: ConfiguratorRoomId) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const name = localized(room.name, locale);

  const handleSelect = () => onSelect(room.id);

  return (
    <motion.article
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      animate={{
        scale: hovered ? 1.03 : 1,
        boxShadow: hovered
          ? "0 24px 48px rgba(0, 0, 0, 0.45)"
          : "0 8px 24px rgba(0, 0, 0, 0.25)",
      }}
      transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl bg-[#262626] text-left"
      onClick={handleSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleSelect();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-2xl">
        <motion.div
          className="absolute inset-0"
          animate={{ scale: hovered ? 1.08 : 1 }}
          transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={room.image}
            alt=""
            className="h-full w-full object-cover"
          />
        </motion.div>
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
          aria-hidden
        />
        <h3 className="pointer-events-none absolute bottom-4 left-4 right-4 font-display text-2xl font-bold text-white drop-shadow-md md:text-3xl">
          {name}
        </h3>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-5 md:px-5 md:pb-5 md:pt-6">
        <div>
          {/* Card button (2026-12-12, user): same version as the
              Produit chooser card buttons (Les Finitions door) —
              white pill, stone-900 text, orange + white on card
              hover. Was a dark-text GhostButton, unreadable on the
              dark card. */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSelect();
            }}
            className="flex w-full items-center justify-center bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900 transition group-hover:bg-brand-orange group-hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
          >
            {visualizeLabel}
          </button>
        </div>
      </div>
    </motion.article>
  );
}

function SceneCard<S extends KitchenScene | TablesScene | BathroomScene>({
  scene,
  locale,
  visualizeLabel,
  soonLabel,
  onSelect,
}: {
  // Shared by the kitchen, tables and bathroom scene pickers
  // (2026-11-18, 2026-11-21): all scene types have the same shape
  // (id, image, name, description, available). The generic keeps
  // onSelect narrow to this scene's id type, so each picker's
  // handler type-checks.
  scene: S;
  locale: Locale;
  visualizeLabel: string;
  soonLabel: string;
  onSelect: (id: S["id"]) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const name = localized(scene.name, locale);
  const description = localized(scene.description, locale);
  const available = scene.available;

  const handleSelect = () => {
    if (available) onSelect(scene.id);
  };

  return (
    <motion.article
      onHoverStart={() => available && setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      animate={{
        scale: hovered ? 1.03 : 1,
        boxShadow: hovered
          ? "0 24px 48px rgba(0, 0, 0, 0.45)"
          : "0 8px 24px rgba(0, 0, 0, 0.25)",
      }}
      transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
      className={`group flex flex-col overflow-hidden rounded-2xl bg-[#262626] text-left ${
        available ? "cursor-pointer" : "cursor-not-allowed opacity-75"
      }`}
      onClick={handleSelect}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && available) {
          e.preventDefault();
          handleSelect();
        }
      }}
      role="button"
      tabIndex={available ? 0 : -1}
      aria-disabled={!available}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-2xl">
        <motion.div
          className="absolute inset-0"
          animate={{ scale: hovered ? 1.08 : 1 }}
          transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={scene.image}
            alt=""
            className="h-full w-full object-cover"
          />
        </motion.div>
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
          aria-hidden
        />
        {!available ? (
          <span className="absolute right-4 top-4 rounded-full bg-brand-orange px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
            {soonLabel}
          </span>
        ) : null}
        <h3 className="pointer-events-none absolute bottom-4 left-4 right-4 font-display text-2xl font-bold text-white drop-shadow-md md:text-3xl">
          {name}
        </h3>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-5 md:px-5 md:pb-5 md:pt-6">
        <p className="text-sm leading-snug text-white/80 md:text-[0.95rem]">
          {description}
        </p>
        <div className="mt-6">
          {/* Card button (2026-12-12, user): same version as the
              Produit chooser card buttons (Les Finitions door) —
              white pill, stone-900 text, orange + white on card
              hover. Unavailable scenes keep the white pill without
              the hover turn (the card dims to 75%). */}
          <button
            type="button"
            disabled={!available}
            onClick={(e) => {
              e.stopPropagation();
              handleSelect();
            }}
            className={`flex w-full items-center justify-center bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange ${
              available
                ? "group-hover:bg-brand-orange group-hover:text-white"
                : "cursor-not-allowed"
            }`}
          >
            {available ? visualizeLabel : soonLabel}
          </button>
        </div>
      </div>
    </motion.article>
  );
}

export default function ConfiguratorPopup({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("configurator.popup");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [selectedRoom, setSelectedRoom] = useState<ConfiguratorRoomId | null>(
    null,
  );
  // Kitchen scene picker (2026-11-17): picking the kitchen opens a
  // second step to choose one of the 3 kitchen scenes.
  const [kitchenScenesOpen, setKitchenScenesOpen] = useState(false);
  // Tables scene picker (2026-11-18): picking the dining table opens
  // a second step to choose one of the 2 tables scenes.
  const [tablesScenesOpen, setTablesScenesOpen] = useState(false);
  // Bathroom scene picker (2026-11-21): picking the bathroom opens
  // a second step to choose one of the 2 bathroom scenes (vanity /
  // shower).
  const [bathroomScenesOpen, setBathroomScenesOpen] = useState(false);

  // Defined before the select handlers: they call it (close the
  // popup before navigating), and the dependency arrays below
  // evaluate it — it must be initialized first, not after them.
  const handleClose = useCallback(() => {
    setSelectedRoom(null);
    setKitchenScenesOpen(false);
    setTablesScenesOpen(false);
    setBathroomScenesOpen(false);
    onClose();
  }, [onClose]);

  // The kitchen and the dining table have working 3D scenes; the
  // other rooms are still to come.
  const handleSelect = useCallback(
    (id: ConfiguratorRoomId) => {
      if (id === "kitchen") {
        setKitchenScenesOpen(true);
        return;
      }
      if (id === "furniture") {
        setTablesScenesOpen(true);
        return;
      }
      // Bathroom (2026-11-21): two bathroom scenes are built now
      // (vanity + shower), so the room opens a scene picker — like
      // the kitchen and the dining table.
      if (id === "bathroom") {
        setBathroomScenesOpen(true);
        return;
      }
      // Living room (2026-11-21): the living-room-2 scene (top
      // view) is built, so the room links straight to the
      // living-room configurator (one scene only, no scene picker).
      if (id === "livingRoom") {
        handleClose();
        router.push("/configurateur-salon");
        return;
      }
      // Edge profiles (2026-11-22): one scene only, so the card
      // links straight to the edge profiles page (no scene picker).
      if (id === "edgeProfiles") {
        handleClose();
        router.push("/configurateur-bords");
        return;
      }
      setSelectedRoom(id);
    },
    [router, handleClose],
  );

  // A kitchen scene is picked from the scene step. The white and
  // wood scenes (2026-11-17) are built, so they link to the kitchen
  // page with the scene param; bl5814 (no param) stays the default.
  // Only an available scene fires (the coming-soon cards are
  // disabled), so this only ever fires for a built scene.
  const handleSelectScene = useCallback(
    (id: KitchenSceneId) => {
      const scene = kitchenScenes.find((s) => s.id === id);
      if (!scene || !scene.available) return;
      // Close the popup before navigating (2026-11-22): the popup
      // must be gone before the page changes, so no popup state
      // or listener survives onto the configurator page.
      handleClose();
      router.push(
        id === "white"
          ? "/configurateur-cuisine?scene=white"
          : id === "wood"
            ? "/configurateur-cuisine?scene=wood"
            : "/configurateur-cuisine",
      );
    },
    [router, handleClose],
  );

  // A tables scene is picked from the scene step. The dining scene
  // (2026-11-14) is built, so it links to the tables page with no
  // param; the oval scene (2026-11-18) is still coming soon and its
  // card is disabled, so this only ever fires for the dining scene
  // until the oval is built — then it will link to
  // /configurateur-tables?scene=oval.
  const handleSelectTablesScene = useCallback(
    (id: TablesSceneId) => {
      const scene = tablesScenes.find((s) => s.id === id);
      if (!scene || !scene.available) return;
      handleClose();
      router.push(
        id === "oval" ? "/configurateur-tables?scene=oval" : "/configurateur-tables",
      );
    },
    [router, handleClose],
  );

  // A bathroom scene is picked from the scene step. The vanity
  // scene (bathroom 3) links to the bathroom page with no param;
  // the shower scene (bathroom 1) links with ?scene=1.
  const handleSelectBathroomScene = useCallback(
    (id: BathroomSceneId) => {
      const scene = bathroomScenes.find((s) => s.id === id);
      if (!scene || !scene.available) return;
      handleClose();
      router.push(
        id === "shower"
          ? "/configurateur-salle-de-bain?scene=1"
          : "/configurateur-salle-de-bain",
      );
    },
    [router, handleClose],
  );

  // Scroll lock (2026-11-22): the popup does NOT lock body scroll
  // itself. The homepage (HomePanelManager) already locks it for
  // its whole lifetime, and the popup only ever opens on the
  // homepage — so a second lock here was redundant AND the cause
  // of the frozen-page bug: it captured "hidden" as its previous
  // value, and on navigating to a scene its cleanup ran after the
  // homepage's cleanup, leaving the new page with body overflow
  // hidden (page fixed until a refresh). Only the Escape listener
  // lives here now.
  useEffect(() => {
    if (!open) {
      setSelectedRoom(null);
      setKitchenScenesOpen(false);
      setTablesScenesOpen(false);
      setBathroomScenesOpen(false);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, handleClose]);

  const selectedRoomData = selectedRoom
    ? configuratorRooms.find((r) => r.id === selectedRoom)
    : null;
  const selectedRoomLabel = selectedRoomData
    ? localized(selectedRoomData.name, locale)
    : "";

  const popupTitle = localized(configuratorPopupCopy.title, locale);
  const popupSubtitle = localized(configuratorPopupCopy.subtitle, locale);
  const visualizeLabel = localized(configuratorPopupCopy.visualizeCta, locale);
  const scenesTitle = localized(kitchenScenesCopy.title, locale);
  const scenesSubtitle = localized(kitchenScenesCopy.subtitle, locale);
  const soonLabel = localized(kitchenScenesCopy.soon, locale);
  const tablesScenesTitle = localized(tablesScenesCopy.title, locale);
  const tablesScenesSubtitle = localized(tablesScenesCopy.subtitle, locale);
  const tablesSoonLabel = localized(tablesScenesCopy.soon, locale);
  const bathroomScenesTitle = localized(bathroomScenesCopy.title, locale);
  const bathroomScenesSubtitle = localized(
    bathroomScenesCopy.subtitle,
    locale,
  );
  const bathroomSoonLabel = localized(bathroomScenesCopy.soon, locale);

  // Scene-picker steps (2026-11-22): the kitchen, tables and
  // bathroom steps all share the same treatment — the shared
  // "Configurateur 3D" header is hidden and the back button sits
  // at the top left instead of centered at the bottom. Only one
  // step can be open at a time, so closing all three is safe.
  const scenePickerOpen =
    kitchenScenesOpen || tablesScenesOpen || bathroomScenesOpen;
  const handleSceneBack = useCallback(() => {
    setKitchenScenesOpen(false);
    setTablesScenesOpen(false);
    setBathroomScenesOpen(false);
  }, []);

  return (
    <ModalPortal>
      <AnimatePresence>
        {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={
            kitchenScenesOpen
              ? "configurator-popup-kitchen-title"
              : tablesScenesOpen
                ? "configurator-popup-tables-title"
                : bathroomScenesOpen
                  ? "configurator-popup-bathroom-title"
                  : "configurator-popup-title"
          }
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md md:p-6"
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={POPUP_OVERLAY_VARIANTS}
          transition={POPUP_TRANSITION}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <motion.div
            className="flex max-h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-[#1a1a1a] shadow-2xl md:rounded-3xl"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={CASCADE_PANEL_VARIANTS}
            transition={CASCADE_TRANSITION}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header title (2026-11-21, extended 2026-11-22 to the
                kitchen and tables steps): the "Configurateur 3D /
                Choisissez votre espace à visualiser" title is hidden
                on every scene-picker step — each step has its own
                title ("Choisissez votre cuisine", "Choisissez votre
                salle de bain", …). The close button stays, and the
                header padding collapses so no empty gap is left
                above the step title. Retour button (2026-11-21,
                extended 2026-11-22): on every scene-picker step the
                back button sits at the top left of the popup
                (mirroring the close button top right) instead of
                centered at the bottom. */}
            <motion.header
              variants={CASCADE_ITEM_VARIANTS}
              className={
                scenePickerOpen
                  ? "relative shrink-0 px-5 pb-2 pt-4 md:px-10 md:pt-5"
                  : "relative shrink-0 px-5 pb-2 pt-8 text-center md:px-10 md:pt-10"
              }
            >
              <button
                type="button"
                onClick={handleClose}
                className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white shadow-lg backdrop-blur-sm transition-all hover:scale-105 hover:border-brand-orange hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/60 md:right-6 md:top-6"
                aria-label="Close"
              >
                <CloseIcon />
              </button>
              {scenePickerOpen ? (
                <GhostButton
                  variant="white"
                  size="sm"
                  onClick={handleSceneBack}
                >
                  <BackIcon className="size-4" />
                  {t("back")}
                </GhostButton>
              ) : (
                <>
                  <h2
                    id="configurator-popup-title"
                    className="font-display text-3xl font-bold text-white md:text-4xl lg:text-[2.75rem]"
                  >
                    {popupTitle}
                  </h2>
                  <p className="mt-3 font-serif text-base text-white/75 md:text-lg">
                    {popupSubtitle}
                  </p>
                </>
              )}
            </motion.header>

            <motion.div variants={CASCADE_ITEM_VARIANTS} className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8 lg:px-10">
              <AnimatePresence mode="wait">
                {kitchenScenesOpen ? (
                  <motion.div
                    key="kitchen-scenes"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <h3
                      id="configurator-popup-kitchen-title"
                      className="text-center font-display text-2xl font-bold text-white md:text-3xl"
                    >
                      {scenesTitle}
                    </h3>
                    <p className="mt-2 text-center font-serif text-base text-white/75 md:text-lg">
                      {scenesSubtitle}
                    </p>
                    <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-5 lg:gap-6">
                      {kitchenScenes.map((scene) => (
                        <SceneCard
                          key={scene.id}
                          scene={scene}
                          locale={locale}
                          visualizeLabel={visualizeLabel}
                          soonLabel={soonLabel}
                          onSelect={handleSelectScene}
                        />
                      ))}
                    </div>
                  </motion.div>
                ) : tablesScenesOpen ? (
                  <motion.div
                    key="tables-scenes"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <h3
                      id="configurator-popup-tables-title"
                      className="text-center font-display text-2xl font-bold text-white md:text-3xl"
                    >
                      {tablesScenesTitle}
                    </h3>
                    <p className="mt-2 text-center font-serif text-base text-white/75 md:text-lg">
                      {tablesScenesSubtitle}
                    </p>
                    <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2 md:gap-5 lg:gap-6">
                      {tablesScenes.map((scene) => (
                        <SceneCard
                          key={scene.id}
                          scene={scene}
                          locale={locale}
                          visualizeLabel={visualizeLabel}
                          soonLabel={tablesSoonLabel}
                          onSelect={handleSelectTablesScene}
                        />
                      ))}
                    </div>
                  </motion.div>
                ) : bathroomScenesOpen ? (
                  <motion.div
                    key="bathroom-scenes"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <h3
                      id="configurator-popup-bathroom-title"
                      className="text-center font-display text-2xl font-bold text-white md:text-3xl"
                    >
                      {bathroomScenesTitle}
                    </h3>
                    <p className="mt-2 text-center font-serif text-base text-white/75 md:text-lg">
                      {bathroomScenesSubtitle}
                    </p>
                    <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2 md:gap-5 lg:gap-6">
                      {bathroomScenes.map((scene) => (
                        <SceneCard
                          key={scene.id}
                          scene={scene}
                          locale={locale}
                          visualizeLabel={visualizeLabel}
                          soonLabel={bathroomSoonLabel}
                          onSelect={handleSelectBathroomScene}
                        />
                      ))}
                    </div>
                  </motion.div>
                ) : selectedRoom === null ? (
                  <motion.div
                    key="grid"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6"
                  >
                    {configuratorRooms.map((room) => (
                      <RoomCard
                        key={room.id}
                        room={room}
                        locale={locale}
                        visualizeLabel={visualizeLabel}
                        onSelect={handleSelect}
                      />
                    ))}
                  </motion.div>
                ) : (
                  <motion.div
                    key="selected"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="mx-auto flex max-w-lg flex-col items-center py-8 text-center md:py-12"
                  >
                    <p className="font-serif text-lg leading-relaxed text-white/90 md:text-xl">
                      {t("selectedMessage", { room: selectedRoomLabel })}
                    </p>
                    <div className="mt-10">
                      {/* Back button (2026-12-12): same white-pill
                          version as the card buttons — was dark text
                          on the dark popup, unreadable. */}
                      <button
                        type="button"
                        onClick={() => setSelectedRoom(null)}
                        className="inline-block bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900 transition hover:bg-brand-orange hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
                      >
                        {t("back")}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </motion.div>
        ) : null}
      </AnimatePresence>
    </ModalPortal>
  );
}
