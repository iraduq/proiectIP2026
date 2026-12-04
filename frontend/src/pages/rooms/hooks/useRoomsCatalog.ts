import React, { useCallback, useEffect, useMemo, useState } from "react"
import { academicApi } from "../../../api/academic"
import { resourceToCatalogItem } from "../../../data/catalog/fromResource"
import { resourcesApi } from "../../../api/resources"
import {
  formatFloorLabel,
  resolveLabMetadata,
} from "../data/roomLocations"
import type { RoomFormState } from "../components/RoomFormModal"
import type { Department, Faculty, Resource, Room } from "../../../types"
import { notify, apiErrorMessage } from "../../../utils/notify"
import { fetchAll } from "../../../utils/fetchAll"

const INITIAL_ROOM_FORM: RoomFormState = {
  departament_id: "",
  nume: "",
  cod: "",
  etaj: "1",
  capacitate: "24",
  descriere: "",
  responsabil_id: "",
}

export function useRoomsCatalog(restrictedEdit = false, canManageStructure = false) {
  const [rooms, setRooms] = useState<Room[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [resources, setResources] = useState<Resource[]>([])
  const [responsibles, setResponsibles] = useState<
    { id_utilizator: number; nume: string; email: string; rol: string | null }[]
  >([])
  const [isLoading, setIsLoading] = useState(true)

  const [search, setSearch] = useState("")
  const [selectedDeptId, setSelectedDeptId] = useState<string>("")
  const [selectedFloor, setSelectedFloor] = useState<string>("ALL")
  const [selectedWing, setSelectedWing] = useState<string>("ALL")
  const [expandedRoomId, setExpandedRoomId] = useState<number | null>(null)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [formData, setFormData] = useState<RoomFormState>(INITIAL_ROOM_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchInitialData = useCallback(async () => {
    try {
      const [depts, facs, res] = await Promise.all([
        fetchAll((page) => academicApi.getDepartments(page)),
        fetchAll((page) => academicApi.getFaculties(page)),
        fetchAll((page) => resourcesApi.getResources(page)),
      ])
      if (canManageStructure) setResponsibles(await academicApi.getRoomResponsibles())
      setDepartments(depts)
      setFaculties(facs)
      setResources(res)
    } catch {
      notify.error("Nu am putut încărca lista de resurse din laboratoare.")
    }
  }, [canManageStructure])

  const fetchRooms = useCallback(async () => {
    setIsLoading(true)
    try {
      const items = await fetchAll((page) =>
        academicApi.getRooms({
          ...page,
          departament_id: selectedDeptId ? Number(selectedDeptId) : undefined,
        })
      )
      setRooms(items)
    } catch (err) {
      setRooms([])
      notify.error(apiErrorMessage(err, "Nu am putut încărca laboratoarele și sălile."))
    } finally {
      setIsLoading(false)
    }
  }, [selectedDeptId])

  useEffect(() => {
    fetchInitialData()
  }, [fetchInitialData])

  useEffect(() => {
    fetchRooms()
  }, [fetchRooms])

  const getDepartmentName = useCallback(
    (room: Room) => {
      if (room.departament_nume) return room.departament_nume
      const dept = departments.find((d) => d.id === room.departament_id)
      if (dept) return dept.nume
      if (room.departament_id === 1) return "Departamentul Calculatoare și Tehnologia Informației"
      if (room.departament_id === 2) return "Departamentul Automatică și Informatică Aplicată"
      if (room.departament_id === 3) return "Departamentul Electronică Aplicată"
      if (room.departament_id === 4) return "Departamentul Comunicații"
      return "Departament Universitar"
    },
    [departments]
  )

  const getFacultyCode = useCallback(
    (room: Room) => {
      const dept = departments.find((d) => d.id === room.departament_id)
      if (dept) {
        const fac = faculties.find((f) => f.id === dept.facultate_id)
        if (fac) return fac.cod
      }
      return room.departament_id <= 2 ? "AC" : "ETcTI"
    },
    [departments, faculties]
  )

  const enrichedRooms = useMemo(
    () =>
      rooms.map((room) => {
        const meta = resolveLabMetadata(room)
        const floorText = formatFloorLabel(room.etaj)
        const equipmentInRoom = resources
          .filter((r) => r.sala_id === room.id)
          .map(resourceToCatalogItem)
        return {
          room,
          meta,
          floorText,
          equipmentInRoom,
          deptName: getDepartmentName(room),
          facCode: getFacultyCode(room),
        }
      }),
    [rooms, resources, getDepartmentName, getFacultyCode]
  )

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enrichedRooms.filter(({ room, meta, floorText, equipmentInRoom, deptName }) => {
      if (selectedDeptId && room.departament_id !== Number(selectedDeptId)) return false
      if (selectedFloor !== "ALL" && floorText.toLowerCase() !== selectedFloor.toLowerCase()) {
        return false
      }
      if (selectedWing !== "ALL" && !meta.wing.toLowerCase().includes(selectedWing.toLowerCase())) {
        return false
      }
      if (!q) return true

      const matchesRoomText =
        room.nume.toLowerCase().includes(q) ||
        room.cod.toLowerCase().includes(q) ||
        meta.shortCode.toLowerCase().includes(q) ||
        meta.building.toLowerCase().includes(q) ||
        meta.wing.toLowerCase().includes(q) ||
        meta.directions.toLowerCase().includes(q) ||
        meta.coordinator.toLowerCase().includes(q) ||
        floorText.toLowerCase().includes(q) ||
        deptName.toLowerCase().includes(q) ||
        (room.descriere || "").toLowerCase().includes(q)

      const matchesEquipment = equipmentInRoom.some(
        (eq) =>
          eq.name.toLowerCase().includes(q) ||
          eq.code.toLowerCase().includes(q) ||
          eq.categoryTag.toLowerCase().includes(q)
      )
      return matchesRoomText || matchesEquipment
    })
  }, [enrichedRooms, search, selectedDeptId, selectedFloor, selectedWing])

  const openCreateModal = () => {
    setEditingRoom(null)
    setFormError(null)
    setFormData({
      ...INITIAL_ROOM_FORM,
      departament_id: departments[0]?.id ? String(departments[0].id) : "1",
    })
    setIsModalOpen(true)
  }

  const openEditModal = (room: Room) => {
    setEditingRoom(room)
    setFormError(null)
    setFormData({
      departament_id: String(room.departament_id),
      nume: room.nume,
      cod: room.cod,
      etaj: String(room.etaj ?? 1),
      capacitate: String(room.capacitate ?? 24),
      descriere: room.descriere || "",
      responsabil_id: room.responsabil ? String(room.responsabil.id_utilizator) : "",
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setIsSubmitting(true)
    try {
      const etajNum = Number(formData.etaj) || 0
      const capNum = Number(formData.capacitate) || 20
      if (editingRoom && restrictedEdit) {
        await academicApi.updateRoom(editingRoom.id, {
          capacitate: capNum,
          descriere: formData.descriere.trim() || null,
        })
      } else if (editingRoom) {
        await academicApi.updateRoom(editingRoom.id, {
          nume: formData.nume.trim(),
          cod: formData.cod.trim().toUpperCase(),
          tip_sala: editingRoom.tip_sala || "LABORATOR",
          etaj: etajNum,
          capacitate: capNum,
          descriere: formData.descriere.trim() || null,
        })
        if (formData.responsabil_id && Number(formData.responsabil_id) !== editingRoom.responsabil?.id_utilizator) {
          await academicApi.assignRoomResponsible(editingRoom.id, Number(formData.responsabil_id))
        }
      } else {
        await academicApi.createRoom({
          departament_id: Number(formData.departament_id),
          nume: formData.nume.trim(),
          cod: formData.cod.trim().toUpperCase(),
          tip_sala: "LABORATOR",
          etaj: etajNum,
          capacitate: capNum,
          descriere: formData.descriere.trim() || null,
          responsabil_id: Number(formData.responsabil_id),
        })
      }
      setIsModalOpen(false)
      fetchRooms()
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { detail?: string } } }
      setFormError(errorObj.response?.data?.detail || "Eroare la salvarea laboratorului.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteRoom = async (room: Room) => {
    if (!window.confirm(`Ștergi laboratorul ${room.nume}? Acțiunea nu poate fi anulată.`)) return
    try {
      await academicApi.deleteRoom(room.id)
      fetchRooms()
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { detail?: string } } }
      notify.error(errorObj.response?.data?.detail || "Laboratorul nu a putut fi șters.")
    }
  }

  const resetFilters = () => {
    setSearch("")
    setSelectedFloor("ALL")
    setSelectedWing("ALL")
    setSelectedDeptId("")
  }

  return {
    roomsCount: rooms.length,
    resourcesCount: resources.length,
    departments,
    responsibles,
    isLoading,
    search,
    setSearch,
    selectedDeptId,
    setSelectedDeptId,
    selectedFloor,
    setSelectedFloor,
    selectedWing,
    setSelectedWing,
    expandedRoomId,
    setExpandedRoomId,
    filteredRooms,
    isModalOpen,
    setIsModalOpen,
    editingRoom,
    formData,
    setFormData,
    formError,
    isSubmitting,
    openCreateModal,
    openEditModal,
    handleSubmit,
    deleteRoom,
    resetFilters,
  }
}
