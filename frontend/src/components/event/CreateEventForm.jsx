import { useState } from "react";
import toast from "react-hot-toast";
import { useEventStore } from "../../stores";
import { useSocietyStore } from "../../stores";
import { Button, Input, Textarea } from "../common";

const CreateEventForm = ({ onSuccess, initialData = null }) => {
  const createEvent = useEventStore((state) => state.createEvent);
  const updateEvent = useEventStore((state) => state.updateEvent);
  const { societies } = useSocietyStore();

  const [formData, setFormData] = useState({
    title: initialData?.title || "",
    description: initialData?.description || "",
    date: initialData
      ? new Date(initialData.date).toISOString().slice(0, 16)
      : "",
    location: initialData?.location || "",
    society: initialData?.society?._id || initialData?.society || "",
    image: initialData?.image || "",
    category: initialData?.category || "other",
    isPublic: initialData?.isPublic !== false,
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const categories = [
    { value: "academic", label: "Academic" },
    { value: "cultural", label: "Cultural" },
    { value: "sports", label: "Sports" },
    { value: "technical", label: "Technical" },
    { value: "social", label: "Social" },
    { value: "other", label: "Other" },
  ];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.title.trim()) {
      newErrors.title = "Event title is required";
    } else if (formData.title.length < 3) {
      newErrors.title = "Title must be at least 3 characters";
    }
    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    }
    if (!formData.date) {
      newErrors.date = "Event date is required";
    } else if (new Date(formData.date) < new Date()) {
      // Allow past dates for editing
      if (!initialData) {
        newErrors.date = "Event date cannot be in the past";
      }
    }
    if (!formData.location.trim()) {
      newErrors.location = "Location is required";
    }
    if (!formData.society) {
      newErrors.society = "Please select a society";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const eventData = {
        ...formData,
        date: new Date(formData.date).toISOString(),
      };

      if (initialData) {
        await updateEvent(initialData._id, eventData);
        toast.success("Event updated successfully!");
      } else {
        await createEvent(eventData);
        toast.success("Event created successfully!");
      }

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to save event";
      toast.error(message);
      if (error.response?.data?.errors) {
        const fieldErrors = {};
        error.response.data.errors.forEach((err) => {
          fieldErrors[err.field] = err.message;
        });
        setErrors(fieldErrors);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Event Title"
        name="title"
        value={formData.title}
        onChange={handleChange}
        error={errors.title}
        placeholder="Enter event title"
      />

      <Textarea
        label="Description"
        name="description"
        value={formData.description}
        onChange={handleChange}
        error={errors.description}
        placeholder="Describe your event..."
        rows={4}
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Society
        </label>
        <select
          name="society"
          value={formData.society}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          disabled={!!initialData}
        >
          <option value="">Select a society</option>
          {societies.map((society) => (
            <option key={society._id} value={society._id}>
              {society.name}
            </option>
          ))}
        </select>
        {errors.society && (
          <p className="mt-1 text-sm text-red-600">{errors.society}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Date & Time
          </label>
          <input
            type="datetime-local"
            name="date"
            value={formData.date}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {errors.date && (
            <p className="mt-1 text-sm text-red-600">{errors.date}</p>
          )}
        </div>

        <Input
          label="Location"
          name="location"
          value={formData.location}
          onChange={handleChange}
          error={errors.location}
          placeholder="Event location"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Category
          </label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <Input
          label="Image URL (optional)"
          name="image"
          value={formData.image}
          onChange={handleChange}
          error={errors.image}
          placeholder="https://example.com/image.jpg"
        />
      </div>

      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="isPublic"
          name="isPublic"
          checked={formData.isPublic}
          onChange={handleChange}
          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
        />
        <label htmlFor="isPublic" className="text-sm text-gray-700">
          Make this event public
        </label>
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading
          ? initialData
            ? "Updating..."
            : "Creating..."
          : initialData
          ? "Update Event"
          : "Create Event"}
      </Button>
    </form>
  );
};

export default CreateEventForm;

