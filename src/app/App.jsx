import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Frame } from '../components/Shell.jsx'
import { useStore } from '../store/useStore.js'

const L = (p) => lazy(p)
const TestScreen = L(() => import('../screens/Test.jsx'))
const SearchScreen = L(() => import('../screens/Search.jsx'))
const Splash = L(() => import('../screens/Splash.jsx'))
const Welcome = L(() => import('../screens/Welcome.jsx'))
const Onboarding = L(() => import('../screens/Onboarding.jsx'))
const Assessment = L(() => import('../screens/Assessment.jsx'))
const Results = L(() => import('../screens/AssessmentResults.jsx'))
const HomeScreen = L(() => import('../screens/Home.jsx'))
const QuranIndex = L(() => import('../screens/QuranIndex.jsx'))
const Mushaf = L(() => import('../screens/Mushaf.jsx'))
const Coach = L(() => import('../screens/Coach.jsx'))
const CoachResults = L(() => import('../screens/CoachResults.jsx'))
const ErrorDetail = L(() => import('../screens/ErrorDetail.jsx'))
const Academy = L(() => import('../screens/Academy.jsx'))
const Tracks = L(() => import('../screens/Tracks.jsx'))
const MasteryMap = L(() => import('../screens/MasteryMap.jsx'))
const Foundations = L(() => import('../screens/Foundations.jsx'))
const Makharij = L(() => import('../screens/Makharij.jsx'))
const LetterLesson = L(() => import('../screens/LetterLesson.jsx'))
const Compare = L(() => import('../screens/Compare.jsx'))
const Sifat = L(() => import('../screens/Sifat.jsx'))
const Tajweed = L(() => import('../screens/Tajweed.jsx'))
const RuleLesson = L(() => import('../screens/RuleLesson.jsx'))
const Timing = L(() => import('../screens/Timing.jsx'))
const Waqf = L(() => import('../screens/Waqf.jsx'))
const Performance = L(() => import('../screens/Performance.jsx'))
const Lesson = L(() => import('../screens/Lesson.jsx'))
const Session = L(() => import('../screens/Session.jsx'))
const Mastery = L(() => import('../screens/Mastery.jsx'))
const Alphabet = L(() => import('../screens/Alphabet.jsx'))
const Mistakes = L(() => import('../screens/Mistakes.jsx'))
const SkillDetail = L(() => import('../screens/SkillDetail.jsx'))
const Teacher = L(() => import('../screens/Teacher.jsx'))
const Settings = L(() => import('../screens/Settings.jsx'))

const Loading = () => (
  <div className="flex-1 grid place-items-center"><div className="w-8 h-8 rounded-full border-2 border-[var(--color-line)] border-t-[var(--color-brand)] animate-spin" /></div>
)

export default function App() {
  const onboarded = useStore((s) => s.profile.onboarded)
  const loc = useLocation()
  return (
    <Frame>
      <Suspense fallback={<Loading />}>
        <Routes location={loc}>
          <Route path="/" element={<Splash />} />
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/assessment" element={<Assessment />} />
          <Route path="/assessment/results" element={<Results />} />
          <Route path="/home" element={onboarded ? <HomeScreen /> : <Navigate to="/welcome" replace />} />
          <Route path="/quran" element={<QuranIndex />} />
          <Route path="/quran/:n" element={<Mushaf />} />
          <Route path="/test" element={<TestScreen />} />
          <Route path="/search" element={<SearchScreen />} />
          <Route path="/coach" element={<Coach />} />
          <Route path="/coach/results" element={<CoachResults />} />
          <Route path="/coach/error/:id" element={<ErrorDetail />} />
          <Route path="/academy" element={<Academy />} />
          <Route path="/academy/tracks" element={<Tracks />} />
          <Route path="/academy/map" element={<MasteryMap />} />
          <Route path="/academy/foundations" element={<Foundations />} />
          <Route path="/academy/makharij" element={<Makharij />} />
          <Route path="/academy/makharij/:ch" element={<LetterLesson />} />
          <Route path="/academy/compare/:id" element={<Compare />} />
          <Route path="/academy/sifat" element={<Sifat />} />
          <Route path="/academy/tajweed" element={<Tajweed />} />
          <Route path="/academy/tajweed/:id" element={<RuleLesson />} />
          <Route path="/academy/timing" element={<Timing />} />
          <Route path="/academy/waqf" element={<Waqf />} />
          <Route path="/academy/performance" element={<Performance />} />
          <Route path="/lesson/:id" element={<Lesson />} />
          <Route path="/session" element={<Session />} />
          <Route path="/mastery" element={<Mastery />} />
          <Route path="/mastery/letters" element={<Alphabet />} />
          <Route path="/mastery/mistakes" element={<Mistakes />} />
          <Route path="/mastery/skill/:id" element={<SkillDetail />} />
          <Route path="/teacher" element={<Teacher />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Frame>
  )
}
