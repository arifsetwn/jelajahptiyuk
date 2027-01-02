import { preview } from "../mystery/rules";
import { TourUI } from "../tour/TourUI";
import { useTour } from "../tour/store";
import { LoadingProgress, LoadingTip } from "./Loading";
import { fetchPlayCount } from "../playCount";
import { setDialogue, useDialogue } from "../street/dialogue";
import { QuickChat } from "../avatar/QuickChat";
import {Social} from "../avatar/Social";
import {Editor} from "../avatar/Editor";
import {editAvatar,useAvatar} from "../avatar/profile";
import {areas as photoAreas} from "../photography/missions";
import {openLens,usePhoto} from "../photography/store";
import {Minimap} from "../minimap/Minimap";
import {LocationModal, PassportModal, Sheet} from "./Passport";
import {createAmbience} from "./planetAudio";
import {edges,nodes,soloLoop,isCampusLane} from "../data/roadNetwork";
import ptiIcon from "../assets/pti-icon.png";
import "@fontsource/fredoka/latin-700.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "./planet.css";
import "./journey.css";
import { useFishing } from "../fishing/useFishing";
import { useSports } from "../sports/useSports";
import { useTeaching } from "../teaching/useTeaching";
import { TEACHING_LOCATION } from "../teaching/game";
import { TeachButton } from "../teaching/TeachButton";
import {
  BookOpen, CaretRight, Play, ArrowsHorizontal, Sparkle, GameController, GraduationCap,
  ArrowCounterClockwise,
  ArrowsOutLineVertical,
  ArrowSquareOut,
  Buildings,
  Camera,
  GlobeHemisphereEast,
  CheckCircle,
  Gauge,
  HandTap,
  Keyboard,
  ChatCircleText,
  UserCircle,
  MapPin,
  MapTrifold,
  MoonStars,
  Question,
  Robot,
  SpeakerHigh,
  SpeakerSlash,
  Sun,
  SunHorizon,
  X,
} from "@phosphor-icons/react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { getLocation, locations } from "../data/locations";
import { useExperience } from "../store/useExperience";
import { TIME_PRESETS, formatClock, isDarkSky, timeLabel } from "./dayCycle";

const Board = lazy(() => import("../menfess/Board").then(m => ({ default: m.Board })));
const PhotoUI = lazy(() => import("../photography/PhotoUI").then(m => ({ default: m.PhotoUI })));
const UmsMap = lazy(() => import("./UmsMap").then(m => ({ default: m.UmsMap })));
const FishingOverlay = lazy(() => import("../fishing/FishingOverlay").then(m => ({ default: m.FishingOverlay })));
const TeachingOverlay = lazy(() => import("../teaching/TeachingOverlay").then(m => ({ default: m.TeachingOverlay })));
const SportsOverlay = lazy(() => import("../sports/SportsOverlay").then(m => ({ default: m.SportsOverlay })));

function IconButton({ label, onClick, active = false, children }: { label: string; onClick: () => void; active?: boolean; children: ReactNode }) {
  return (
    <button className={`icon-button ${active ? "is-active" : ""}`} type="button" aria-label={label} title={label} onClick={onClick}>
      {children}
    </button>
  );
}

function Dialog({ title, onClose, children, className = "" }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div ref={dialogRef} className={`dialog ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <button type="button" className="dialog-close" aria-label={`Tutup ${title}`} onClick={onClose}>
          <X size={22} weight="bold" />
        </button>
        {children}
      </div>
    </div>
  );
}

function ProfileButton(){
  const {saved,temporary}=useAvatar()
  return <button type="button" className="av-profile" aria-label="Edit avatar" title={temporary?"Avatar hanya tersimpan untuk sesi ini":"Edit avatar"} onClick={()=>editAvatar()}>
    <UserCircle size={22} weight="fill"/><span>{saved.name||"Edit avatar"}</span>
  </button>
}
function openBoard() {
  useExperience.setState({
    boardOpen: true,
    helpOpen: false,
    moveInput: { x: 0, z: 0 },
  });
}

function StartScreen() {
  const [showComplete, setShowComplete] = useState(true);
  const [playCount, setPlayCount] = useState("");
  useEffect(() => { void fetchPlayCount().then(setPlayCount); }, []);
  const ready = useExperience((s) => s.assetsLoaded);
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => setShowComplete(false), 1250);
    return () => clearTimeout(timer);
  }, [ready]);
  const flying = useExperience((s) => s.flying);
  const timeOfDay = useExperience((s) => s.timeOfDay);
  const darkSky = isDarkSky(timeOfDay);
  const sound = useExperience((s) => s.soundEnabled);
  const quality = useExperience((s) => s.quality);
  const help = useExperience((s) => s.helpOpen);
  const { launch, toggleSound, toggleQuality, setHelpOpen } =
    useExperience.getState();
  const requested = useRef(false);
  useEffect(()=>{
    if(!ready || requested.current) return;
    const params = new URLSearchParams(location.search);
    const destination = getLocation(params.get("tujuan"));
    if(!preview && !destination && params.get("main")!=="1") return;
    requested.current=true;
    if(destination)useExperience.getState().navigateTo(destination.id);
    if(useAvatar.getState().saved.name) launch();
    else editAvatar(true);
  },[ready,launch]);
  const rooms = locations.filter((l) => l.category === "pti_fkip").length;
  return (
    <>
      <section
        className={"planet" + (flying ? " departing" : "") + (darkSky ? " is-night" : "")}
        inert={flying || help}
        aria-labelledby="welcome-title"
      >
        {!ready && <div className="loading-globe" aria-hidden="true" style={{"--globe": `url(${import.meta.env.BASE_URL}seo/globe.webp)`} as React.CSSProperties} />}
        <header>
          <div className="planet-brand">
            <img src={ptiIcon} alt="PTI UMS" />
            <span>
              Pendidikan Teknik Informatika
              <small>Universitas Muhammadiyah Surakarta</small>
            </span>
          </div>
          <nav aria-label="Pengaturan">
            <ProfileButton/>
            <IconButton
              label={sound ? "Matikan suara" : "Aktifkan suara"}
              onClick={toggleSound}
            >
              {sound ? (
                <SpeakerHigh weight="fill" />
              ) : (
                <SpeakerSlash weight="fill" />
              )}
            </IconButton>
            <IconButton
              label={
                quality === "detail" ? "Kualitas detail" : "Kualitas ringan"
              }
              active={quality === "detail"}
              onClick={toggleQuality}
            >
              <Gauge weight="bold" />
            </IconButton>
          </nav>
        </header>
        <div className="planet-copy">
          <h1 id="welcome-title">
            <Sparkle weight="fill" />
            Jelajah <strong>PTI UMS</strong>
            <Sparkle weight="fill" />
          </h1>
          <p>{ready ? <>{showComplete ? "Kampus siap · 100%" : "Kenali kampus, temukan ceritamu."}{playCount && <><br /><strong>{playCount}</strong></>}</> : <LoadingTip />}</p>
          <div className="planet-actions">
            <button
              className={
                "primary-button " + (ready ? "is-ready" : "is-loading")
              }
              disabled={!ready}
              onClick={()=>useAvatar.getState().saved.name?launch():editAvatar(true)}
            >
              {ready ? (
                <>
                  <Play weight="fill" />
                  Mulai Jelajah
                </>
              ) : (
                <LoadingProgress />
              )}
            </button>
            <button className="planet-help" onClick={() => setHelpOpen(true)}>
              <GameController weight="bold" />
              Cara Bermain
            </button>
          </div>
        </div>
        <div id="planet-preview" hidden />
        {ready && (
          <div className="planet-hint">
            <ArrowsHorizontal weight="bold" />
            Geser globe · Ketuk gedung
          </div>
        )}
        <footer>
          <span>
            <MapPin weight="fill" />
            {locations.length} Lokasi
          </span>
          <span>
            <GraduationCap weight="fill" />
            {rooms} Ruang PTI
          </span>
          <span>
            <Buildings weight="fill" />
            {locations.length - rooms} Ikon UMS
          </span>
        </footer>
      </section>
      <HelpModal />
    </>
  );
}

function BackgroundAudio() {
  const started = useExperience((state) => state.started);
  const soundEnabled = useExperience((state) => state.soundEnabled);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio=audioRef.current;
    if(!audio||!soundEnabled)return;
    let ambience:ReturnType<typeof createAmbience>|undefined;
    const sync=()=>{
      if(document.hidden){
        audio.pause();
        ambience?.stop();
        return;
      }
      if(started){
        audio.volume=.32;
        if(audio.paused)void audio.play().catch(()=>{});
      }else if(window.AudioContext){
        ambience??=createAmbience();
        ambience.play();
      }
    }
    // A stored preference may need a new gesture to unlock browser audio.
    if(started||navigator.userActivation?.hasBeenActive!==false) sync();
    document.addEventListener("pointerdown",sync);
    document.addEventListener("keydown",sync);
    document.addEventListener("visibilitychange",sync);
    return ()=>{
      document.removeEventListener("pointerdown",sync);
      document.removeEventListener("keydown",sync);
      document.removeEventListener("visibilitychange",sync);
      audio.pause();
      ambience?.dispose();
    };
  },[started,soundEnabled]);

  return (
    <audio
      ref={audioRef}
      src={`${import.meta.env.BASE_URL}apple_cider.ogg`}
      loop
      preload="none"
    />
  );
}

function Header() {
  const [cameraSettingsOpen, setCameraSettingsOpen] = useState(false);
  const [timePanelOpen, setTimePanelOpen] = useState(false);
  const soundEnabled = useExperience((state) => state.soundEnabled);
  const quality = useExperience((state) => state.quality);
  const cameraMode = useExperience((state) => state.cameraMode);
  const cameraHeight = useExperience((state) => state.cameraHeight);
  const timeOfDay = useExperience((state) => state.timeOfDay);
  const mapOpen = useExperience((state) => state.mapOpen);
  const tourPhase = useTour((state) => state.phase);
  const tourActive =
    tourPhase === "summoning" ||
    tourPhase === "intro" ||
    tourPhase === "guiding" ||
    tourPhase === "explaining" ||
    tourPhase === "celebrating";
  const toggleSound = useExperience((state) => state.toggleSound);
  const toggleQuality = useExperience((state) => state.toggleQuality);
  const toggleCamera = useExperience((state) => state.toggleCamera);
  const setCameraHeight = useExperience((state) => state.setCameraHeight);
  const setTimeOfDay = useExperience((state) => state.setTimeOfDay);
  const setMapOpen = useExperience((state) => state.setMapOpen);
  const setHelpOpen = useExperience((state) => state.setHelpOpen);

  const hourMod = timeOfDay % 24;
  const TimeIcon =
    hourMod >= 6 && hourMod < 17
      ? Sun
      : hourMod >= 17 && hourMod < 19
        ? SunHorizon
        : MoonStars;
  const applyRealtimeClock = () => {
    const now = new Date();
    setTimeOfDay(now.getHours() + now.getMinutes() / 60);
  };

  return (
    <header className="app-header">
      <a className="compact-brand" href={import.meta.env.BASE_URL} aria-label="Jelajah PTI UMS, kembali ke awal">
        <img src={ptiIcon} alt="" />
        <span>jelajah<strong>PTI</strong></span>
      </a>
      <ProfileButton/>
      <Social/>
      <nav className="header-actions" aria-label="Kontrol pengalaman">
        <IconButton label={soundEnabled ? "Matikan suara" : "Aktifkan suara"} active={soundEnabled} onClick={toggleSound}>
          {soundEnabled ? <SpeakerHigh size={21} /> : <SpeakerSlash size={21} />}
        </IconButton>
        <IconButton label={`Kualitas ${quality === "detail" ? "detail" : "ringan"}`} active={quality === "detail"} onClick={toggleQuality}>
          <Gauge size={21} />
        </IconButton>
        <IconButton label={cameraMode === "follow" ? "Lihat globe" : "Ikuti karakter"} active={cameraMode === "overview"} onClick={toggleCamera}>
          {cameraMode === "follow" ? <GlobeHemisphereEast size={21} /> : <Camera size={21} />}
        </IconButton>
        <IconButton
          label={tourActive ? "Berhenti Tur Robot" : "Panggil Robot Tour Guide"}
          active={tourActive}
          onClick={() => {
            const t = useTour.getState();
            if (tourActive) t.stopTour();
            else t.summonRobot();
          }}
        >
          <Robot size={21} />
        </IconButton>
        <div className="time-control">
          <IconButton
            label={`Atur waktu (${formatClock(timeOfDay)} · ${timeLabel(timeOfDay)})`}
            active={timePanelOpen}
            onClick={() => {
              setTimePanelOpen((open) => !open);
              setCameraSettingsOpen(false);
            }}
          >
            <TimeIcon size={21} />
          </IconButton>
          {timePanelOpen && (
            <div className="camera-height-panel time-control-panel">
              <div className="camera-height-heading">
                <span>Waktu kampus</span>
                <strong>{formatClock(timeOfDay)} · {timeLabel(timeOfDay)}</strong>
              </div>
              <input
                aria-label="Atur jam waktu kampus"
                type="range"
                min="0"
                max="24"
                step="0.25"
                value={timeOfDay}
                onChange={(event) => setTimeOfDay(Number(event.target.value))}
              />
              <div className="camera-height-scale" aria-hidden="true">
                <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
              </div>
              <div className="time-presets">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className={`time-preset-btn ${Math.abs(timeOfDay - preset.hour) < 0.2 ? "is-active" : ""}`}
                    onClick={() => setTimeOfDay(preset.hour)}
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  className="time-preset-btn time-preset-now"
                  onClick={applyRealtimeClock}
                >
                  Sekarang
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="camera-height-control">
          <IconButton
            label="Atur ketinggian kamera"
            active={cameraSettingsOpen}
            onClick={() => {
              setCameraSettingsOpen((open) => !open);
              setTimePanelOpen(false);
            }}
          >
            <ArrowsOutLineVertical size={21} />
          </IconButton>
          {cameraSettingsOpen && (
            <div className="camera-height-panel">
              <div className="camera-height-heading">
                <span>Ketinggian kamera</span>
                <strong>{cameraHeight}</strong>
              </div>
              <input
                aria-label="Ketinggian kamera"
                type="range"
                min="12"
                max="30"
                step="1"
                value={cameraHeight}
                onChange={(event) => setCameraHeight(Number(event.target.value))}
              />
              <div className="camera-height-scale" aria-hidden="true">
                <span>Rendah</span><span>Normal</span><span>Tinggi</span>
              </div>
            </div>
          )}
        </div>
        {cameraMode==="follow"&&<IconButton label="Fotografer Kampus (C)" onClick={openLens}><Camera size={21}/></IconButton>}
        <IconButton label="Buka peta" active={mapOpen} onClick={() => setMapOpen(true)}>
          <MapTrifold size={21} />
        </IconButton>
        <IconButton label="Buka bantuan" onClick={() => setHelpOpen(true)}>
          <Question size={21} weight="bold" />
        </IconButton>
      </nav>
    </header>
  );
}

function ProgressPanel() {
  const visited = useExperience((state) => state.visitedLocationIds);
  const ptiCount = locations.filter((location) => location.category === "pti_fkip" && visited.includes(location.id)).length;
  const umsCount = locations.filter((location) => location.category === "landmark_ums" && visited.includes(location.id)).length;
  const ptiTotal = locations.filter((location) => location.category === "pti_fkip").length;
  const umsTotal = locations.filter((location) => location.category === "landmark_ums").length;

  return (
    <button type="button" aria-haspopup="dialog" className="progress-panel" onClick={useExperience.getState().openPassport} aria-label={`Buka paspor, ${visited.length} dari ${locations.length} lokasi`}>
      <span className="pass-label">
        <BookOpen weight="fill" size={21} /> Paspor Jelajah
        <CaretRight weight="bold" size={16} />
      </span>
      <span className="progress-number">
        <strong>{visited.length}</strong> dari {locations.length} lokasi
      </span>
      <span className="pass-track" aria-hidden="true">
        <span style={{ width: (100 * visited.length / locations.length) + "%" }} />
      </span>
      <span className="progress-groups">
        <span>Ruang PTI <strong>{ptiCount}/{ptiTotal}</strong></span>
        <span>Ikon UMS <strong>{umsCount}/{umsTotal}</strong></span>
      </span>
    </button>
  );
}

function NearbyPrompt() {
  const fishingBusy = useFishing(s => s.nearby || s.session.phase !== "idle");
  const sportsBusy = useSports(s => s.nearby !== null || s.session.phase !== "idle");
  const teaching = useTeaching(s => s.session.phase !== "idle");
  const nearbyId = useExperience((state) => state.nearbyLocationId);
  const activeId = useExperience((state) => state.activeLocationId);
  const mapOpen = useExperience((state) => state.mapOpen);
  const helpOpen = useExperience((state) => state.helpOpen);
  const openLocation = useExperience((state) => state.openLocation);
  const nearBoard = useExperience(s => s.boardNear && s.cameraMode === "follow");
  if (teaching) return null;
  if(nearBoard && !activeId && !mapOpen && !helpOpen && !fishingBusy && !sportsBusy)
    return <div className="nearby-prompt"><span>Mading PTI</span><button onClick={openBoard}>Baca menfess <kbd>E</kbd></button></div>;
  const location = getLocation(nearbyId);

  if (!location || activeId || mapOpen || helpOpen || fishingBusy || sportsBusy) return null;

  return (
    <div className="nearby-prompt">
      <span><MapPin size={18} weight="fill" /> {location.mapLabel}</span>
      {location.id === TEACHING_LOCATION && <TeachButton />}
      <button type="button" onClick={() => openLocation(location.id)}>
        Lihat informasi <kbd>E</kbd>
      </button>
    </div>
  );
}

function HelpModal() {
  const dialogue = useDialogue(s => s.enabled);
  const helpOpen = useExperience((state) => state.helpOpen);
  const setHelpOpen = useExperience((state) => state.setHelpOpen);
  if (!helpOpen) return null;

  const close = () => setHelpOpen(false);
  const tips = [
    { icon: Keyboard, title: "Berjalan", text: "Gunakan WASD atau tombol panah di komputer. Di ponsel, geser joystick di kiri bawah untuk berjalan. Lepaskan untuk berhenti." },
    { icon: HandTap, title: "Melihat sekeliling", text: "Seret layar untuk melihat sekitar. Maju mengikuti arah layar. Berhenti 2 detik di dekat pintu agar kamera menghadap gedung." },
    { icon: MapPin, title: "Mengumpulkan stempel", text: "Tekan E atau ketuk tombol informasi di dekat gedung. Kunjunganmu masuk ke Paspor Jelajah." },
    { icon: MapTrifold, title: "Mencari tujuan", text: "Tekan M atau ketuk minimap. Pilih lokasi, lalu ikuti garis oranye. Ketuk N untuk mengunci arah utara." },
    { icon: GlobeHemisphereEast, title: "Menjelajahi globe", text: "Ketuk ikon globe, lalu seret untuk memutar. Cubit layar atau gulir untuk mengatur jarak." },
    { icon: Camera, title: "Fotografer Kampus", text: "Tekan C atau ketuk kamera. Seret untuk membidik, cubit untuk zoom, lalu tekan Spasi atau tombol rana. Buka Album untuk mencari misi." },
    { icon: GameController, title: "Bermain di kampus", text: "Dekati lapangan untuk bermain basket atau sepak bola. Mau memancing? Cari dermaga di danau. Ingin mencoba jadi guru? Datangi Gedung B." },
  ];

  return (
    <Sheet name="Panduan jelajah" close={close}>
      <div className="pass-book guide" tabIndex={0} role="region" aria-label="Cara bermain">
        <div className="pass-meta"><GameController weight="fill" size={22}/> PANDUAN JELAJAH</div>
        <h2>Yuk, kenali kampusmu!</h2>
        <p>Kunjungi {locations.length} lokasi untuk melengkapi Paspor Jelajah.</p>
        <label style={{ display: "flex", alignItems: "center", gap: 10, paddingBlock: 12, cursor: "pointer" }}>
          <input type="checkbox" checked={dialogue} onChange={e => setDialogue(e.target.checked)}
            style={{ width: 20, height: 20, accentColor: "#285bc3" }} />
          Tampilkan sapaan NPC saat berpapasan
        </label>
        <ul>
          {tips.map(({icon: Icon, title, text}) => (
            <li key={title}>
              <Icon size={28} weight="duotone" aria-hidden="true" />
              <div><strong>{title}</strong>{text}</div>
            </li>
          ))}
          <li className="guide-menfess">
            <ChatCircleText size={28} weight="duotone" aria-hidden="true" />
            <div>
              <strong>
                <button type="button" onClick={openBoard}>
                  Buka Menfess PTI <span aria-hidden="true">→</span>
                </button>
              </strong>
              Baca cerita warga kampus atau kirim pesan anonim ke mading PTI.
            </div>
          </li>
        </ul>
      </div>
      <footer>
        <a href="https://github.com/arifsetwn/jelajahptiyuk" target="_blank" rel="noopener noreferrer">
          Repositori proyek <ArrowSquareOut size={18} aria-hidden="true" />
        </a>
        <button type="button" onClick={close}>Siap menjelajah <Play weight="fill" /></button>
      </footer>
    </Sheet>
  );
}

function CampusMap() {
  const [geographic,setGeographic]=useState(false);
  const mapOpen = useExperience((state) => state.mapOpen);
  const setMapOpen = useExperience((state) => state.setMapOpen);
  const visited = useExperience((state) => state.visitedLocationIds);
  const view = useExperience(s=>s.mapView);
  const target = useExperience(s=>s.mapTarget);
  const navigate = useExperience(s=>s.navigateTo);
  useEffect(()=>{if(!mapOpen || target) setGeographic(false)},[mapOpen,target]);
  if (!mapOpen) return null;
  if (view==="passport") return <PassportModal/>;

  return (
    <Sheet name="Peta perjalanan" close={() => setMapOpen(false)}>
      <div className="map-dialog journey" key={String(geographic)}>
        <div className="journey-top">
          <h2><MapTrifold weight="duotone" />{geographic ? "Denah UMS" : "Peta perjalanan"}</h2>
          <button type="button" className="ums-switch" onClick={()=>setGeographic(!geographic)}>
            {geographic ? "← Peta permainan" : "Denah geografis UMS →"}
          </button>
        </div>
        {geographic ? <Suspense fallback={<p role="status">Memuat…</p>}><UmsMap/></Suspense> : <>
          <div className="journey-status">
            <strong>{visited.length} dari {locations.length} lokasi dikunjungi</strong>
            <progress aria-label="Progres kunjungan" max={locations.length} value={visited.length}/>
          </div>
          {target ? <button className="route-start" onClick={()=>navigate(target)}>Arahkan ke {photoAreas.find(a=>a.id===target)?.name??getLocation(target)?.mapLabel} →</button> :
            <p>Pilih pin atau nama lokasi untuk memulai navigasi.</p>}
      <div className="map-layout">
        <div className="campus-map" aria-label="Peta skematik lokasi">
          <div className="map-zone map-zone-kampus-1"><span>Kampus 1</span></div>
          <div className="map-zone map-zone-kampus-2"><span>Kampus 2</span></div>
          <div className="map-zone map-zone-edutorium"><span>Edutorium</span></div>
          <svg aria-hidden="true" viewBox="-45 -74 90 132" preserveAspectRatio="none" style={{position:'absolute',inset:0,width:'100%',height:'100%'}}>
            {edges.filter(([a])=>!soloLoop.includes(a)).map(([a,b])=>
              a === "leftGate" && b === "leftNorth" ?
                <path key={a+b} d={`M${nodes[a][0]} ${nodes[a][1]} V58 M${nodes[b][0]} ${nodes[b][1]} V-74`} stroke="#fbf5dc" strokeWidth={4}/> :
              <line key={a+b} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]}
                y2={soloLoop.includes(b)?Math.sign(nodes[a][1])*74:nodes[b][1]} stroke={isCampusLane(a,b)?"#869aa0":"#fbf5dc"} strokeWidth={isCampusLane(a,b)?2.3:4}/>)}
          </svg>
          <div className="map-river" aria-hidden="true" />
          {locations.map((location) => {
            const left = `${((location.position[0] + 45) / 90) * 100}%`;
            const top = `${((location.position[2] + 74) / 132) * 100}%`;
            const isVisited = visited.includes(location.id);
            return (
              <button onClick={()=>navigate(location.id)}
                key={location.id}
                className={`map-pin ${target===location.id?"pass-target":""} ${isVisited ? "is-visited" : ""}`}
                style={{ left, top, "--pin-color": location.accent } as React.CSSProperties}
                aria-label={`Arahkan ke ${location.title}${isVisited ? ", sudah dikunjungi" : ""}`}
                title={location.title}
              >
                {isVisited ? <CheckCircle size={17} weight="fill" /> : location.id.replace("L", "")}
              </button>
            );
          })}
        </div>
        <div className="map-list">
          {([["kampus_1","Kampus 1"],["kampus_2","Kampus 2"],["edutorium","Edutorium"]] as const).map(([area,title])=>(
            <section key={area}>
              <h3>{title}</h3>
              {locations.filter(l=>l.campusArea===area).sort((a,b)=>a.id.localeCompare(b.id)).map(location=>{
                const done=visited.includes(location.id);
                return <button key={location.id} onClick={()=>navigate(location.id)}
                  aria-current={target===location.id?"location":undefined}
                  aria-label={location.mapLabel+(done?", sudah dikunjungi":"")}
                  className={done?"visited":""}>
                  <span>{done?<CheckCircle size={20} weight="fill"/>:location.id.slice(1)}</span>
                  {location.mapLabel}
                </button>
              })}
            </section>
          ))}
        </div>
      </div>
      <div className="journey-key" aria-label="Legenda minimap">
        <b>Minimap</b><span>🟡 Belum dikunjungi</span><span>✅ Sudah dikunjungi</span>
        <span>⭐ Ikon Solo</span><span>🟠 Rute aktif</span>
      </div>
      <p>Ke Solo, ikuti Jl. Garuda Mas ke utara lewat Edutorium atau ke selatan lewat gerbang.</p>
      </>}
      </div>
    </Sheet>
  );
}

function CompletionModal() {
  const open = useExperience((state) => state.completionOpen);
  const setOpen = useExperience((state) => state.setCompletionOpen);
  const resetProgress = useExperience((state) => state.resetProgress);
  const [resetPending, setResetPending] = useState(false);
  if (!open) return null;

  return (
    <Dialog title="Jelajah selesai" onClose={() => setOpen(false)} className="completion-dialog">
      <div className="completion-seal"><CheckCircle size={54} weight="fill" /></div>
      <p className="eyebrow">Perjalanan lengkap</p>
      <h2>Kamu sudah mengenal PTI dan UMS.</h2>
      <p>Terima kasih telah mengunjungi seluruh ruang belajar dan landmark dalam Jelajah PTI-UMS.</p>
      <a className="primary-button full-button" href="https://pti.ums.ac.id/" target="_blank" rel="noopener noreferrer">
        Kunjungi website PTI UMS <ArrowSquareOut size={20} weight="bold" />
      </a>
      {resetPending ? (
        <div className="reset-confirmation" role="alert">
          <p>Hapus seluruh status kunjungan di perangkat ini?</p>
          <div>
            <button type="button" onClick={() => setResetPending(false)}>Batal</button>
            <button type="button" onClick={() => { resetProgress(); setResetPending(false); }}>Hapus progres</button>
          </div>
        </div>
      ) : (
        <button className="text-button" type="button" onClick={() => setResetPending(true)}>
          <ArrowCounterClockwise size={18} /> Mulai ulang progres
        </button>
      )}
    </Dialog>
  );
}

function TouchControls() {
  const fishingActive = useFishing(s => s.session.phase !== "idle");
  const sportsActive = useSports(s => s.session.phase !== "idle");
  const paused = useExperience(s => Boolean(s.mapOpen || s.helpOpen || s.activeLocationId || s.completionOpen));
  const teaching = useTeaching(s => s.session.phase !== "idle");
  return fishingActive || sportsActive || teaching || paused ? null : <Joystick />;
}

function Joystick() {
  const pointer = useRef<number | null>(null);
  const knob = useRef<HTMLSpanElement>(null);

  const reset = useCallback(() => {
    if (pointer.current === null) return;
    pointer.current = null;
    knob.current?.style.removeProperty("transform");
    useExperience.getState().setMoveInput({ x: 0, z: 0 });
  }, []);

  useEffect(() => {
    window.addEventListener("blur", reset);
    window.addEventListener("resize", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      reset();
      window.removeEventListener("blur", reset);
      window.removeEventListener("resize", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [reset]);

  function move(event: React.PointerEvent<HTMLDivElement>) {
    if (pointer.current !== event.pointerId || !knob.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const radius = (bounds.width - knob.current.offsetWidth) / 2;
    const dx = event.clientX - bounds.left - bounds.width / 2;
    const dy = event.clientY - bounds.top - bounds.height / 2;
    const distance = Math.hypot(dx, dy);
    const scale = distance < 5 ? 0 : 1 / Math.max(radius, distance);
    const x = dx * scale;
    const z = dy * scale;
    knob.current.style.transform = `translate(${x * radius}px, ${z * radius}px)`;
    useExperience.getState().setMoveInput({ x, z });
  }

  function stop(event: React.PointerEvent<HTMLDivElement>) {
    if (pointer.current === event.pointerId) reset();
  }

  return (
    <div
      className="joystick"
      role="group"
      aria-label="Joystick untuk berjalan"
      onContextMenu={event => event.preventDefault()}
      onPointerDown={event => {
        if (pointer.current !== null || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = event.pointerId;
        move(event);
      }}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
    >
      <span ref={knob} />
    </div>
  );
}

export function Interface() {
  const editing=useAvatar(s=>s.editing);
  const boardOpen=useExperience(s=>s.boardOpen);
  const photography=usePhoto(s=>s.mode!=="off");
  const fishingActive = useFishing(s => s.session.phase !== "idle");
  const sportsActive = useSports(s => s.session.phase !== "idle");
  const tourGuiding = useTour(
    (s) =>
      s.phase === "summoning" ||
      s.phase === "intro" ||
      s.phase === "guiding" ||
      s.phase === "explaining" ||
      s.phase === "celebrating",
  );
  const teaching = useTeaching(s => s.session.phase !== "idle");
  const started = useExperience((state) => state.started);
  const overview=useExperience(s=>s.cameraMode==="overview");
  if (!started) return <><BackgroundAudio /><StartScreen />{editing&&<Editor/>}</>;

  return (
    <>
      <BackgroundAudio />
      <div className="interface-layer">
        <Suspense fallback={null}><PhotoUI/></Suspense>
        {editing && <Editor/>}
        {boardOpen && <Suspense fallback={<p role="status">Memuat…</p>}><Board/></Suspense>}
        {!photography&&!boardOpen&&!editing&&<>
        {!fishingActive && !sportsActive && !teaching && <Header />}
        <Minimap hidden={!!(overview || sportsActive || fishingActive || teaching)} />
        {!fishingActive && !sportsActive && !teaching && !overview && <ProgressPanel />}
        {!fishingActive && !sportsActive && !teaching && !overview && <QuickChat />}
        {!fishingActive && !sportsActive && !teaching && !overview && <TourUI />}
        {!tourGuiding && <NearbyPrompt />}
        {overview ? <div className="globe-tip">Seret untuk memutar · Cubit atau gulir untuk zoom
          <button onClick={()=>useExperience.getState().toggleCamera()}>Kembali ke karakter</button>
        </div> : <TouchControls />}
        <Suspense fallback={null}><FishingOverlay /></Suspense>
        <Suspense fallback={null}><SportsOverlay /></Suspense>
        <Suspense fallback={null}><TeachingOverlay /></Suspense>
        <LocationModal />
        <HelpModal />
        <CampusMap />
        <CompletionModal />
        </>}
      </div>
    </>
  );
}
