"""
neo4j_graph_writer.py - Stores tracking data in Neo4j graph
Run this alongside your pipeline (via Kafka or direct calls)
"""
from neo4j import GraphDatabase
import os
from datetime import datetime


def _to_public_url(path_or_url, base_url=None):
    """Convert local path to public URL"""
    if not isinstance(path_or_url, str):
        return path_or_url
    value = path_or_url.strip()
    if not value:
        return value
    if value.startswith("data:image/"):
        return value
    if value.startswith(("http://", "https://")):
        return value
    rel = value.lstrip("/").replace("\\", "/")
    if base_url:
        return f"{base_url.rstrip('/')}/{rel}"
    return f"http://localhost:5000/{rel}"


class Neo4jGraphWriter:
    def __init__(self):
        self.uri = os.getenv("NEO4J_URI", "bolt://localhost:7687")
        self.user = os.getenv("NEO4J_USER", "neo4j")
        self.password = os.getenv("NEO4J_PASSWORD", "password123")
        self.driver = None
    
    def connect(self):
        self.driver = GraphDatabase.driver(self.uri, auth=(self.user, self.password))
        return self
    
    def close(self):
        if self.driver:
            self.driver.close()
    
    def create_video_node(self, video_name, duration, fps):
        with self.driver.session() as session:
            session.run("""
                MERGE (v:Video {name: $name})
                SET v.duration = $duration, v.fps = $fps, v.processedAt = datetime()
                RETURN v
            """, {"name": video_name, "duration": duration, "fps": fps})
    
    def create_track_node(self, track_id, video_name, first_thumbnail, first_timestamp):
        with self.driver.session() as session:
            session.run("""
                MERGE (t:Track {trackId: $track_id, videoName: $video_name})
                SET t.firstThumbnail = $thumbnail,
                    t.firstSeen = $timestamp,
                    t.lastSeen = $timestamp
                RETURN t
            """, {"track_id": track_id, "video_name": video_name, 
                  "thumbnail": first_thumbnail, "timestamp": first_timestamp})
    
    def add_track_attribute(self, track_id, video_name, attr_type, attr_value):
        with self.driver.session() as session:
            session.run("""
                MATCH (t:Track {trackId: $track_id, videoName: $video_name})
                MERGE (a:Attribute {type: $attr_type, value: $attr_value})
                MERGE (t)-[:HAS_ATTRIBUTE]->(a)
            """, {"track_id": track_id, "video_name": video_name,
                  "attr_type": attr_type, "attr_value": attr_value})
    
    def add_track_appearance(self, track_id, video_name, frame_timestamp, frame_url, clip_id):
        with self.driver.session() as session:
            session.run("""
                MATCH (t:Track {trackId: $track_id, videoName: $video_name})
                MERGE (f:Frame {timestamp: $timestamp, videoName: $video_name})
                SET f.frameUrl = $frame_url
                MERGE (t)-[:APPEARS_IN]->(f)
                SET t.lastSeen = $timestamp
                MERGE (c:Clip {clipId: $clip_id, videoName: $video_name})
                MERGE (c)-[:CONTAINS_FRAME]->(f)
            """, {"track_id": track_id, "video_name": video_name,
                  "timestamp": frame_timestamp, "frame_url": frame_url,
                  "clip_id": clip_id})

    def add_spatial_relation(self, track_id1, track_id2, video_name, relation_type, distance, timestamp):
        with self.driver.session() as session:
            session.run("""
                MATCH (t1:Track {trackId: $tid1, videoName: $video_name})
                MATCH (t2:Track {trackId: $tid2, videoName: $video_name})
                MERGE (t1)-[r:INTERACTS_WITH {type: $rel_type, atTime: $timestamp}]->(t2)
                SET r.distance = $distance
            """, {"tid1": track_id1, "tid2": track_id2, "video_name": video_name,
                  "rel_type": relation_type, "distance": distance, "timestamp": timestamp})


# Singleton instance
_neo4j_writer = None

def get_neo4j_writer():
    global _neo4j_writer
    if _neo4j_writer is None:
        _neo4j_writer = Neo4jGraphWriter().connect()
    return _neo4j_writer