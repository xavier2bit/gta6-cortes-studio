import os
import cv2
import numpy as np
from typing import Dict, Any, List

try:
    from scenedetect import open_video, SceneManager, ContentDetector, AdaptiveDetector
    SCENEDETECT_AVAILABLE = True
except ImportError:
    SCENEDETECT_AVAILABLE = False

class VisualAnalyzer:
    """
    Video Scene and Visual Motion Analyzer using PySceneDetect (with OpenCV fallback).
    Identifies camera cuts, scene changes, and visual shifts.
    """
    def __init__(self, threshold: float = 27.0):
        self.threshold = threshold

    def detect_scenes(self, video_path: str, max_duration_sec: float = None) -> List[Dict[str, float]]:
        """Detects scene cuts using PySceneDetect when available, or OpenCV histogram diffs as fallback."""
        if SCENEDETECT_AVAILABLE:
            try:
                video = open_video(video_path)
                scene_manager = SceneManager()
                scene_manager.add_detector(ContentDetector(threshold=self.threshold))

                # Run scene detection
                scene_manager.detect_scenes(video, show_progress=False)
                scene_list = scene_manager.get_scene_list()

                scenes = []
                for i, scene in enumerate(scene_list):
                    start_sec = scene[0].get_seconds()
                    end_sec = scene[1].get_seconds()
                    if max_duration_sec and start_sec > max_duration_sec:
                        break
                    scenes.append({
                        "scene_idx": i + 1,
                        "start": round(start_sec, 2),
                        "end": round(min(end_sec, max_duration_sec) if max_duration_sec else end_sec, 2),
                        "duration": round(end_sec - start_sec, 2)
                    })

                return scenes
            except Exception as e:
                print(f"[VisualAnalyzer] Error in PySceneDetect: {e}. Falling back to OpenCV detector.")

        # Robust OpenCV fallback (sampling at 4 fps)
        return self._detect_scenes_opencv(video_path, max_duration_sec)

    def _detect_scenes_opencv(self, video_path: str, max_duration_sec: float = None) -> List[Dict[str, float]]:
        """Detects scene cuts using OpenCV HSV histogram correlation."""
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            return []

        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        sample_interval = max(1, int(fps / 4.0)) # 4 amostras por segundo
        cuts = [0.0]
        prev_hist = None
        frame_idx = 0

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break

            current_time = frame_idx / fps
            if max_duration_sec and current_time > max_duration_sec:
                break

            if frame_idx % sample_interval == 0:
                hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
                hist = cv2.calcHist([hsv], [0, 1], None, [30, 32], [0, 180, 0, 256])
                cv2.normalize(hist, hist, alpha=0, beta=1, norm_type=cv2.NORM_MINMAX)

                if prev_hist is not None:
                    sim = cv2.compareHist(prev_hist, hist, cv2.HISTCMP_CORREL)
                    # Queda abrupta de correlação indica troca de plano/câmera
                    if sim < 0.55:
                        if current_time - cuts[-1] >= 1.0: # Mínimo 1s entre cortes
                            cuts.append(round(current_time, 2))
                prev_hist = hist

            frame_idx += 1

        cap.release()

        # Converte pontos de corte em cenas
        total_time = current_time if 'current_time' in locals() else (max_duration_sec or 30.0)
        if max_duration_sec:
            total_time = min(total_time, max_duration_sec)

        if len(cuts) == 1:
            return [{"scene_idx": 1, "start": 0.0, "end": round(total_time, 2), "duration": round(total_time, 2)}]

        scenes = []
        for i in range(len(cuts) - 1):
            scenes.append({
                "scene_idx": i + 1,
                "start": cuts[i],
                "end": cuts[i + 1],
                "duration": round(cuts[i + 1] - cuts[i], 2)
            })

        if cuts[-1] < total_time:
            scenes.append({
                "scene_idx": len(scenes) + 1,
                "start": cuts[-1],
                "end": round(total_time, 2),
                "duration": round(total_time - cuts[-1], 2)
            })

        return scenes

    def get_nearest_scene_cut(self, timestamp: float, scenes: List[Dict[str, float]], max_distance: float = 3.0) -> float:
        """Finds the closest clean scene cut within max_distance seconds."""
        closest = timestamp
        min_dist = float('inf')

        for s in scenes:
            for cut in [s["start"], s["end"]]:
                dist = abs(cut - timestamp)
                if dist < min_dist and dist <= max_distance:
                    min_dist = dist
                    closest = cut

        return closest
