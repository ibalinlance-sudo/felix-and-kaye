"use client"

import { Fragment, Suspense, useState, useCallback, useEffect, type ReactNode } from "react"
import { motion } from "motion/react"
import dynamic from "next/dynamic"
import { Hero as MainHero } from "@/components/sections/hero"
import { Welcome } from "@/components/sections/welcome"
import { Hero as InvitationHero } from "@/components/loader/Hero"
import { LoadingScreen } from "@/components/loader/LoadingScreen"
import { OpeningCard, OPENING_CARD_MOBILE_MEDIA } from "@/components/loader/OpeningCard"
import { Navbar } from "@/components/navbar"
import { AppState } from "@/components/types"
import { prefetchInvitationData } from "@/lib/invitation-data"
import { useSiteConfig } from "@/hooks/use-site-config"
import { WeddingPlaylist } from "@/components/sections/wedding-playlist"
import { PlainBubbles } from "@/components/loader/PlainBubbles"
import type { SponsorsList } from "@/components/sections/entourage"
import { IvoryBackdrop, ivorySectionStyle } from "@/components/ivory-backdrop"
import { hiddenPartsCss, normalizeHiddenSections, normalizeSectionOrder } from "@/lib/site-sections"
import { textStylesCss } from "@/lib/site-text-styles"

// Wait this long after the loader starts before mounting the invitation sections behind it
const MAIN_MOUNT_DELAY_MS = 400

const Silk = dynamic(() => import("@/components/silk"), { ssr: false })
const GuestList = dynamic(() => import("@/components/sections/guest-list").then(mod => ({ default: mod.GuestList })), { ssr: false })

// Below-the-fold sections are split into separate chunks to shrink the initial bundle.
const CoupleVideo = dynamic(() => import("@/components/sections/couple-video").then(mod => mod.CoupleVideo))
const LoveStory = dynamic(() => import("@/components/sections/love-story").then(mod => mod.LoveStory))
const Countdown = dynamic(() => import("@/components/sections/countdown").then(mod => mod.Countdown))
const Gallery = dynamic(() => import("@/components/sections/gallery").then(mod => mod.Gallery))
const MessageVideo = dynamic(() => import("@/components/sections/message-video").then(mod => mod.MessageVideo))
const Messages = dynamic(() => import("@/components/sections/messages").then(mod => mod.Messages))
const Details = dynamic(() => import("@/components/sections/details").then(mod => mod.Details))
const WeddingTimeline = dynamic(() => import("@/components/sections/wedding-timeline").then(mod => mod.WeddingTimeline))
const Entourage = dynamic(() => import("@/components/sections/entourage").then(mod => mod.Entourage))
const BookOfGuests = dynamic(() => import("@/components/sections/book-of-guests").then(mod => mod.BookOfGuests))
const FAQ = dynamic(() => import("@/components/sections/faq").then(mod => mod.FAQ))
const Registry = dynamic(() => import("@/components/sections/registry").then(mod => mod.Registry))
const SnapShare = dynamic(() => import("@/components/sections/snap-share").then(mod => mod.SnapShare))
const SeeYouThere = dynamic(() => import("@/components/sections/see-you-there").then(mod => mod.SeeYouThere))
const Footer = dynamic(() => import("@/components/sections/footer").then(mod => mod.Footer))

const mainEntryEase = [0.22, 1, 0.36, 1] as const
const CINEMATIC_ENTRY_MS = 3000

const detailsShellVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: 0.01 },
  },
}

const silkBackdropVariants = {
  hidden: { opacity: 0, scale: 1.08 },
  show: {
    opacity: 1,
    scale: 1,
    transition: { duration: 1.45, ease: mainEntryEase, delay: 0.42 },
  },
}

const navbarRevealVariants = {
  hidden: { opacity: 0, y: -28 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.88, ease: mainEntryEase, delay: 0.72 },
  },
}

// No CSS filter (blur) on these page-sized wrappers: WebKit paints a filtered element into one
// offscreen image, and the sections wrapper is thousands of pixels tall — on iPhones (3× screens)
// that runs to hundreds of MB and iOS kills the tab ("A problem repeatedly occurred…").
// `blur(0px)` counts too, so the cost stayed after the reveal. Fade + slide only.
const heroRevealVariants = {
  hidden: { opacity: 0, y: 52, scale: 1.05 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 1.28, ease: mainEntryEase, delay: 0.58 },
  },
  // Photo hand-off: the envelope's photo card flies into the hero's cover, so the hero must
  // already be in its final place (its cover and copy are revealed by loading-screen.css)
  inPlace: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0 },
  },
}

const sectionsRevealVariants = {
  hidden: { opacity: 0, y: 40 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 1.08, ease: mainEntryEase, delay: 0.86 },
  },
}

/** WebGL Silk needs a hex color. */
// Silk behind the invitation sections (React Bits Silk, components/silk.jsx), in the motif sage
const SILK_COLOR = "#8FABC6" // motif sage
const SILK_SHEEN_COLOR = "#F7F4EE" // highlights tinted blush ivory

type InvitationPageProps = {
  /** Which principal-sponsor sheet the entourage shows (googleAPI.sponsorsInviteOne / Two) */
  sponsorsList?: SponsorsList
  /** false hides the entourage section (e.g. /inviteguest) */
  showEntourage?: boolean
}

export function InvitationPage({ sponsorsList, showEntourage = true }: InvitationPageProps = {}) {
  // Skip loading/landing only when returning from /gallery.
  // The flag is set by the "View Full Gallery" button and cleared immediately
  // here so a page refresh always replays the loading screen.
  const [appState, setAppState] = useState<AppState>(() => {
    if (typeof window !== "undefined") {
      const returning = sessionStorage.getItem("returnFromGallery")
      if (returning === "true") {
        sessionStorage.removeItem("returnFromGallery")
        return AppState.DETAILS
      }
    }
    return AppState.LOADING
  })
  const siteConfig = useSiteConfig()
  const enableDecor = process.env.NEXT_PUBLIC_ENABLE_DECOR !== 'false'
  const [showInvitation, setShowInvitation] = useState(false)
  const [loadingOverlayVisible, setLoadingOverlayVisible] = useState(
    () => appState === AppState.LOADING,
  )
  // Ribbon-tied opening card shown before the loader; the loader only starts once it's tapped open.
  // Turn it off with `openingCard.enabled` in content/site.ts to start straight on the loader.
  const openingCardEnabled = siteConfig.openingCard?.enabled ?? true
  const [openingCardVisible, setOpeningCardVisible] = useState(
    () => appState === AppState.LOADING && openingCardEnabled,
  )
  const [loaderStarted, setLoaderStarted] = useState(
    () => appState !== AppState.LOADING || !openingCardEnabled,
  )
  const [heroEnterFromLoading, setHeroEnterFromLoading] = useState(false)
  const [enteringFromInvite, setEnteringFromInvite] = useState(false)
  const [photoHandoff, setPhotoHandoff] = useState(false)

  // When returning from /gallery, scroll to the #gallery hash in the URL
  useEffect(() => {
    if (appState !== AppState.DETAILS) return
    const hash = window.location.hash
    if (!hash) return
    // Small delay lets the page paint before scrolling
    const id = setTimeout(() => {
      const el = document.querySelector(hash)
      if (el) el.scrollIntoView({ behavior: "smooth" })
    }, 100)
    return () => clearTimeout(id)
  }, [appState])

  // Opening card on phones only (openingCard.mobileOnly): larger screens skip it and start
  // straight on the loading screen. Until this runs, CSS covers the card on those screens.
  const openingCardMobileOnly = siteConfig.openingCard?.mobileOnly ?? true
  useEffect(() => {
    if (!openingCardVisible || !openingCardMobileOnly) return
    if (window.matchMedia(OPENING_CARD_MOBILE_MEDIA).matches) return
    setOpeningCardVisible(false)
    setLoaderStarted(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- decided once, on first load
  }, [])

  // The invitation sections (<main>) are hidden behind the opening card / loader at first, so
  // they aren't server-rendered: they used to be ~95% of the first HTML, and a phone had to lay
  // all of it out before it could paint the card (≈5s on a mid-range phone). They mount in the
  // browser shortly after the loader starts — behind it, with the whole loader to get ready —
  // or right away when coming back from /gallery.
  const [mainMounted, setMainMounted] = useState(false)
  useEffect(() => {
    if (mainMounted) return
    if (appState !== AppState.LOADING) {
      setMainMounted(true)
      return
    }
    // Wait until the opening card's doors have fully opened: mounting every section mid-swing
    // (Safari has no requestIdleCallback, so it used to land ~400ms into the 3D door animation)
    // piled the whole page on top of the card + loader and crashed phone tabs
    if (!loaderStarted || openingCardVisible) return
    let idle = 0
    const timer = window.setTimeout(() => {
      if ("requestIdleCallback" in window) {
        idle = window.requestIdleCallback(() => setMainMounted(true), { timeout: 1500 })
      } else {
        setMainMounted(true)
      }
    }, MAIN_MOUNT_DELAY_MS)
    return () => {
      window.clearTimeout(timer)
      if (idle) window.cancelIdleCallback(idle)
    }
  }, [appState, loaderStarted, mainMounted, openingCardVisible])

  const handleOpeningCardOpenStart = useCallback(() => setLoaderStarted(true), [])
  const handleOpeningCardOpened = useCallback(() => setOpeningCardVisible(false), [])

  const handleLoadingFadeStart = useCallback(() => {
    setShowInvitation(true)
    setHeroEnterFromLoading(true)
  }, [])

  const handleLoadingComplete = useCallback(() => {
    setAppState(AppState.LANDING)
    setLoadingOverlayVisible(false)
  }, [])

  const handleTransitionStart = useCallback((mode?: "photo") => {
    setPhotoHandoff(mode === "photo")
    setEnteringFromInvite(true)
    setAppState(AppState.DETAILS)
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [])

  const handleOpenInvitation = useCallback(() => {
    setShowInvitation(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
    window.setTimeout(() => setEnteringFromInvite(false), CINEMATIC_ENTRY_MS)
  }, [])

  const detailsVisible = appState === AppState.DETAILS
  const pageScrollLocked = appState !== AppState.DETAILS
  const cinematicEntry = enteringFromInvite && detailsVisible

  // Each reorderable section (ids from lib/site-sections.ts)
  const renderSection = (id: string): ReactNode => {
    switch (id) {
      case "welcome":
        return <Welcome />
      case "loveStory":
        return (
          // Circle pattern behind the love story
          <div className="relative">
            <PlainBubbles />
            <LoveStory skyBackdrop={false} />
          </div>
        )
      case "countdown":
        return <Countdown />
      case "gallery":
        return <Gallery />
      case "messages":
        return <Messages />
      case "details":
        return <Details />
      case "weddingTimeline":
        return <WeddingTimeline />
      case "entourage":
        return showEntourage ? <Entourage sponsorsList={sponsorsList} /> : null
      case "guestList":
        return <GuestList />
      case "bookOfGuestsFaq":
        return (
          // One continuous cream lace ground behind Book of Guests and FAQ — no seam between them
          <div className="relative isolate" style={ivorySectionStyle}>
            {/* Lace edging + gilded top rule, and one double border around both sections */}
            <IvoryBackdrop />
            {siteConfig.bookOfGuests.showFrame && <div className="deco-frame" aria-hidden="true" />}
            <BookOfGuests background={false} />
            <FAQ background={false} />
          </div>
        )
      case "registry":
        return <Registry />
      case "playlist":
        return <WeddingPlaylist />
      case "snapShare":
        return <SnapShare />
      case "seeYouThere":
        // Full-bleed photo section — paints its own background
        return <SeeYouThere />
      default:
        return null
    }
  }

  useEffect(() => {
    prefetchInvitationData({ sponsorsList, entourage: showEntourage })
  }, [sponsorsList, showEntourage])

  return (
      <div className={`relative min-h-screen bg-cloud text-charcoal selection:bg-birch selection:text-nut font-sans ${pageScrollLocked ? "overflow-hidden" : ""}`}>
        {/* Dashboard → Site content: hidden parts and per-section text styles */}
        {(siteConfig.hiddenParts?.length > 0 || Object.keys(siteConfig.textStyles ?? {}).length > 0) && (
          <style>{hiddenPartsCss(siteConfig.hiddenParts) + textStylesCss(siteConfig.textStyles)}</style>
        )}
        {openingCardVisible && (
          <OpeningCard
            onOpenStart={handleOpeningCardOpenStart}
            onOpened={handleOpeningCardOpened}
          />
        )}

        {loadingOverlayVisible && loaderStarted && (
          <LoadingScreen
            onFadeStart={handleLoadingFadeStart}
            onComplete={handleLoadingComplete}
          />
        )}

        {(loadingOverlayVisible || showInvitation) && (
          <InvitationHero
            onOpen={handleOpenInvitation}
            onTransitionStart={handleTransitionStart}
            enterFromLoading={heroEnterFromLoading}
            visible={showInvitation}
          />
        )}

        {/* The sections below are lazy chunks; their own boundary lets the opening card / loader
            hydrate (and respond to taps) without waiting for every chunk to arrive */}
        {mainMounted && (
        <Suspense fallback={null}>
        <main className="relative w-full h-full">

          <motion.div
            className={detailsVisible ? "" : "pointer-events-none"}
            initial={false}
            variants={detailsShellVariants}
            animate={detailsVisible ? "show" : "hidden"}
          >
            {cinematicEntry && !photoHandoff && (
              <motion.div
                className="fixed inset-0 z-[28] pointer-events-none bg-[#F8F9FB]"
                aria-hidden="true"
                initial={{ clipPath: "circle(0% at 50% 46%)", opacity: 0.98 }}
                animate={{ clipPath: "circle(145% at 50% 46%)", opacity: 0 }}
                transition={{ duration: 1.55, delay: 0.12, ease: mainEntryEase }}
              />
            )}

            {enableDecor && (
              <motion.div
                className="fixed inset-0 z-0 pointer-events-none"
                variants={silkBackdropVariants}
                initial={false}
                animate={cinematicEntry ? "show" : detailsVisible ? "show" : "hidden"}
                transition={cinematicEntry ? undefined : { duration: 0.01 }}
              >
                <Suspense
                  fallback={
                    <div className="h-full w-full bg-[var(--color-welcome-bg-soft)]" />
                  }
                >
                  <Silk
                    color={SILK_COLOR}
                    sheenColor={SILK_SHEEN_COLOR}
                    speed={5}
                    scale={1}
                    rotation={0}
                    sheen={0.5}
                    depth={0.5}
                    glow={0.3}
                    noiseIntensity={1.5}
                    mouseInteraction
                    clickRipple
                    intro
                  />
                </Suspense>
              </motion.div>
            )}

            <div className="relative z-10">
              {appState === AppState.DETAILS && (
                <motion.div
                  variants={navbarRevealVariants}
                  initial={false}
                  animate={cinematicEntry ? "show" : "show"}
                  transition={cinematicEntry ? undefined : { duration: 0.01 }}
                >
                  <Navbar />
                </motion.div>
              )}
              {/* Spacer so content starts below fixed navbar (h-12 sm:h-14 md:h-16) */}
              {appState === AppState.DETAILS && <div className="h-12 sm:h-14 md:h-16" aria-hidden />}
              <motion.div
                variants={heroRevealVariants}
                initial={false}
                animate={
                  cinematicEntry && photoHandoff ? "inPlace" : cinematicEntry ? "show" : detailsVisible ? "show" : "hidden"
                }
                transition={cinematicEntry ? undefined : { duration: 0.01 }}
              >
                <MainHero />
              </motion.div>
              <motion.div
                variants={sectionsRevealVariants}
                initial={false}
                animate={cinematicEntry ? "show" : detailsVisible ? "show" : "hidden"}
                transition={cinematicEntry ? undefined : { duration: 0.01 }}
              >
              {/* Hero and footer stay put; the rest follow siteConfig.sectionOrder, minus
                  siteConfig.hiddenSections (dashboard → Site content) */}
              {normalizeSectionOrder(siteConfig.sectionOrder)
                .filter((id) => !normalizeHiddenSections(siteConfig.hiddenSections).includes(id))
                .map((id) => (
                <Fragment key={id}>{renderSection(id)}</Fragment>
              ))}
              <div className="relative isolate" style={ivorySectionStyle}>
                {/* Cream lace ground + lace edging (same as the other sections) and a double border around the footer */}
                <IvoryBackdrop />
                {siteConfig.seeYouThere.plain.showFrame && <div className="deco-frame" aria-hidden="true" />}
                <Footer background={false} />
              </div>
              </motion.div>
            </div>
          </motion.div>
        </main>
        </Suspense>
        )}

      </div>
  )
}