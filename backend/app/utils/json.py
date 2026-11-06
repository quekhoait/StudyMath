from enum import Enum
from flask import jsonify, make_response


class StatusResponse(Enum):
    SUCCESS = "success"
    ERROR = "error"
    PENDING = "pending"


def NewPackage(status: StatusResponse, message: str, data=None, status_code=200):
    """
    Chuẩn hóa cấu trúc JSON trả về cho Client theo chuẩn EventBooking:
    {
        "status": "success" | "error" | "pending",
        "message": "...",
        "data": { ... }
    }
    """
    serialized_data = None

    if data is not None:
        if hasattr(data, "to_dict") and callable(getattr(data, "to_dict")):
            serialized_data = data.to_dict()
        elif isinstance(data, list):
            serialized_data = [
                item.to_dict() if hasattr(item, "to_dict") and callable(getattr(item, "to_dict")) else item
                for item in data
            ]
        elif isinstance(data, dict):
            serialized_data = data.copy()
        else:
            serialized_data = data

    body = {
        "status": status.value if hasattr(status, "value") else str(status),
        "message": message,
    }

    if serialized_data is not None:
        body["data"] = serialized_data

        # Hỗ trợ tương thích ngược cho frontend (res.token, res.user)
        if isinstance(serialized_data, dict):
            if "token" in serialized_data:
                body["token"] = serialized_data["token"]
            if "user" in serialized_data:
                body["user"] = serialized_data["user"]

    return make_response(jsonify(body), status_code)

