from typing import Any, Literal
from pydantic import BaseModel, Field, field_validator


ProductUnit = Literal["kg", "quintal", "dozen", "crate", "bunch"]
AvailabilityStatus = Literal["In Stock", "Low Stock", "Pre-Harvest", "Out of Stock"]
ModerationStatus = Literal["approved", "pending", "flagged", "rejected"]
RequestStatus = Literal["Pending", "Accepted", "Dispatched", "Completed", "Cancelled", "Rejected"]
BuyerSegment = Literal["Consumer", "Retailer", "Wholesaler"]
VerificationStatus = Literal["Pending", "Verified", "Suspended"]
ReportStatus = Literal["Open", "Investigating", "Resolved", "Dismissed"]
ReportTargetType = Literal["Product", "Order", "Farmer", "User"]
ReportSeverity = Literal["Low", "Medium", "High"]


class ProfileUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=30)
    buyerSegment: BuyerSegment | None = None
    organization: str | None = Field(default=None, max_length=150)
    district: str | None = Field(default=None, max_length=80)
    taluk: str | None = Field(default=None, max_length=80)
    pinCode: str | None = Field(default=None, pattern=r"^[0-9]{6}$")
    address: str | None = Field(default=None, max_length=300)


class FarmerProfileUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    farmName: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = Field(default=None, max_length=30)
    village: str | None = Field(default=None, max_length=100)
    taluk: str | None = Field(default=None, max_length=100)
    district: str | None = Field(default=None, max_length=80)
    pinCode: str | None = Field(default=None, pattern=r"^[0-9]{6}$")
    acreage: str | None = Field(default=None, max_length=60)
    farmingMethod: str | None = Field(default=None, max_length=150)
    bio: str | None = Field(default=None, max_length=1000)
    primaryCrops: list[str] | None = None


class ProductCreateIn(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    variety: str | None = Field(default=None, max_length=120)
    category: str = Field(min_length=2, max_length=80)
    district: str = Field(min_length=2, max_length=80)
    taluk: str | None = Field(default=None, max_length=80)
    pinCode: str | None = Field(default=None, pattern=r"^[0-9]{6}$")
    price: float = Field(ge=0)
    unit: ProductUnit = "kg"
    minOrderQty: float = Field(default=1, gt=0)
    availableQty: float = Field(default=0, ge=0)
    harvestDate: str | None = None
    shelfLife: str | None = Field(default=None, max_length=100)
    grade: str | None = Field(default=None, max_length=120)
    isOrganic: bool = False
    availability: AvailabilityStatus | None = None
    image: str | None = None
    apmcCropKey: str | None = Field(default=None, max_length=80)
    description: str | None = Field(default=None, max_length=2000)
    highlights: list[str] | None = None


class ProductUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    variety: str | None = Field(default=None, max_length=120)
    category: str | None = Field(default=None, min_length=2, max_length=80)
    district: str | None = Field(default=None, min_length=2, max_length=80)
    taluk: str | None = Field(default=None, max_length=80)
    pinCode: str | None = Field(default=None, pattern=r"^[0-9]{6}$")
    price: float | None = Field(default=None, ge=0)
    unit: ProductUnit | None = None
    minOrderQty: float | None = Field(default=None, gt=0)
    availableQty: float | None = Field(default=None, ge=0)
    harvestDate: str | None = None
    shelfLife: str | None = Field(default=None, max_length=100)
    grade: str | None = Field(default=None, max_length=120)
    isOrganic: bool | None = None
    availability: AvailabilityStatus | None = None
    image: str | None = None
    apmcCropKey: str | None = Field(default=None, max_length=80)
    description: str | None = Field(default=None, max_length=2000)


class PurchaseRequestCreateIn(BaseModel):
    productId: str = Field(min_length=1)
    quantity: float = Field(gt=0)
    buyerName: str = Field(min_length=2, max_length=120)
    buyerSegment: BuyerSegment = "Consumer"
    buyerPhone: str = Field(min_length=7, max_length=30)
    buyerLocation: str = Field(min_length=2, max_length=300)
    deliveryMode: str = Field(default="Direct Farm Van Delivery", max_length=100)
    notes: str | None = Field(default=None, max_length=1000)


class PurchaseRequestStatusUpdateIn(BaseModel):
    status: RequestStatus
    statusNote: str | None = Field(default=None, max_length=500)


class MessageCreateIn(BaseModel):
    recipientId: str | None = None
    farmerId: str | None = None
    buyerId: str | None = None
    productId: str | None = None
    text: str = Field(min_length=1, max_length=2000)

    @field_validator("text")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Message text cannot be empty.")
        return cleaned


class SavedProductCreateIn(BaseModel):
    productId: str = Field(min_length=1)


class ReportCreateIn(BaseModel):
    reportType: str = Field(min_length=2, max_length=120)
    targetType: ReportTargetType
    targetId: str = Field(min_length=1, max_length=120)
    targetTitle: str = Field(min_length=2, max_length=200)
    reason: str = Field(min_length=5, max_length=1500)
    severity: ReportSeverity = "Medium"


class AdminFarmerVerifyIn(BaseModel):
    verificationStatus: VerificationStatus


class AdminProductModerateIn(BaseModel):
    moderationStatus: ModerationStatus


class AdminReportUpdateIn(BaseModel):
    status: ReportStatus
    resolutionNotes: str | None = Field(default=None, max_length=1000)


class AdminUserStatusIn(BaseModel):
    status: Literal["Active", "Suspended"]


class HealthOut(BaseModel):
    status: str
    service: str
    supabaseConfigured: bool
    databaseReachable: bool
    mode: str
    detail: Any = None
