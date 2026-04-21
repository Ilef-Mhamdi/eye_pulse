"""
kafka_consumer_neo4j.py - Consumes Kafka messages and writes to Neo4j
Run this as a separate process
"""
from kafka import KafkaConsumer
import json
import os
from neo4j import GraphDatabase
import threading
import time

class Neo4jKafkaConsumer:
    def __init__(self):
        self.consumer = KafkaConsumer(
            'track-detections', 'clothing-detections',
            bootstrap_servers=os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092"),
            value_deserializer=lambda x: json.loads(x.decode('utf-8')),
            auto_offset_reset='latest',
            enable_auto_commit=True
        )
        self.neo4j_driver = GraphDatabase.driver(
            os.getenv("NEO4J_URI", "bolt://localhost:7687"),
            auth=(os.getenv("NEO4J_USER", "neo4j"), os.getenv("NEO4J_PASSWORD", "password"))
        )
    
    def start(self):
        print("🚀 Kafka → Neo4j consumer started")
        for message in self.consumer:
            data = message.value
            msg_type = data.get('type')
            
            if msg_type == 'track_detection':
                self._handle_track_detection(data)
            elif msg_type == 'clothing':
                self._handle_clothing_detection(data)
    
    def _handle_track_detection(self, data):
        with self.neo4j_driver.session() as session:
            session.run("""
                MERGE (t:Track {trackId: $tid, videoName: $video})
                SET t.lastSeen = $ts
                MERGE (f:Frame {timestamp: $ts, videoName: $video})
                SET f.bbox = $bbox
                MERGE (t)-[:APPEARS_IN]->(f)
            """, {
                "tid": data['trackId'],
                "video": data['videoName'],
                "ts": data['timestamp'],
                "bbox": data['bbox']
            })
            print(f"✅ Neo4j updated: Track {data['trackId']} at {data['timestamp']}")
    
    def _handle_clothing_detection(self, data):
        with self.neo4j_driver.session() as session:
            session.run("""
                MATCH (t:Track {trackId: $tid, videoName: $video})
                MERGE (a:Attribute {type: 'clothing_color', value: $color})
                MERGE (t)-[:HAS_ATTRIBUTE]->(a)
                MERGE (a2:Attribute {type: 'clothing_type', value: $clothing})
                MERGE (t)-[:HAS_ATTRIBUTE]->(a2)
            """, {
                "tid": data['trackId'],
                "video": data['videoName'],
                "color": data['color'],
                "clothing": data['clothingType']
            })
            print(f"👕 Neo4j updated: Track {data['trackId']} clothing")

if __name__ == "__main__":
    consumer = Neo4jKafkaConsumer()
    consumer.start()