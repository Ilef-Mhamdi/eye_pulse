"""
kafka_producer.py - Streams detections to Kafka for Neo4j consumer
"""
from kafka import KafkaProducer
import json
import os

class KafkaDetectionProducer:
    def __init__(self):
        self.producer = KafkaProducer(
            bootstrap_servers=os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092"),
            value_serializer=lambda v: json.dumps(v).encode('utf-8')
        )
    
    def send_track_detection(self, track_id, video_name, timestamp, bbox, attributes):
        self.producer.send('track-detections', {
            'type': 'track_detection',
            'trackId': track_id,
            'videoName': video_name,
            'timestamp': timestamp,
            'bbox': bbox,
            'attributes': attributes
        })
    
    def send_clothing_detection(self, track_id, video_name, color, clothing_type):
        self.producer.send('clothing-detections', {
            'type': 'clothing',
            'trackId': track_id,
            'videoName': video_name,
            'color': color,
            'clothingType': clothing_type
        })