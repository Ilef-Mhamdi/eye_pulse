"""
kafka_consumer.py - Consumes messages from Kafka for real-time processing
Run this as a separate process: python kafka_consumer.py
"""
from kafka import KafkaConsumer
import json
import os

def start_consumer():
    consumer = KafkaConsumer(
        'video-detections',
        bootstrap_servers=os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092"),
        value_deserializer=lambda x: json.loads(x.decode('utf-8')),
        auto_offset_reset='latest',
        enable_auto_commit=True
    )
    
    print("🚀 Kafka consumer started. Waiting for messages...")
    
    for message in consumer:
        data = message.value
        print(f"📨 Received: {data.get('type')} for video {data.get('video_name')}")
        # Process your message here (e.g., update another database, trigger alerts)

if __name__ == "__main__":
    start_consumer()