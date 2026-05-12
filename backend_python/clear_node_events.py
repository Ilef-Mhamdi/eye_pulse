import requests

def clear_events():
    # This depends on your Node backend – typical endpoints:
    # DELETE /api/historique or POST /api/clear
    # Ask your Node developer or check the API.
    # If no clear endpoint exists, you can manually delete the database file.
    print("Attempting to clear Node backend events...")
    try:
        # Try DELETE
        resp = requests.delete("http://localhost:5001/api/historique")
        if resp.status_code == 200:
            print("Cleared successfully.")
            return
    except:
        pass
    try:
        # Try POST with empty data
        resp = requests.post("http://localhost:5001/api/clear", json={})
        if resp.status_code == 200:
            print("Cleared successfully.")
            return
    except:
        pass
    print("No clear endpoint found. You must stop Node backend and delete the historique file manually.")
    print("Common locations: historique.json, database.sqlite, or similar.")

if __name__ == "__main__":
    clear_events()