#!/bin/bash

# Script to create GitHub labels from labeler.yml
# Usage: ./create-github-labels.sh

set -e

REPO="dylarcher/GenX"
LABELER_FILE=".github/labeler.yml"

# Colors for different priority levels
declare -A PRIORITY_COLORS=(
    [1]="d73a4a"    # Red - Highest priority
    [2]="f85149"    # Light red - Critical priority
    [3]="ff6b35"    # Orange - High priority
    [4]="fbca04"    # Yellow - Medium-high priority
    [5]="0e8a16"    # Green - Medium priority
    [6]="5319e7"    # Purple - Low priority
)

# Check if gh CLI is installed
if ! command -v gh &> /dev/null; then
    echo "❌ GitHub CLI (gh) is not installed. Please install it first:"
    echo "   brew install gh"
    echo "   or visit https://cli.github.com/"
    exit 1
fi

# Check if user is authenticated
if ! gh auth status &> /dev/null; then
    echo "❌ Not authenticated with GitHub CLI. Please run:"
    echo "   gh auth login"
    exit 1
fi

# Check if labeler.yml exists
if [[ ! -f "$LABELER_FILE" ]]; then
    echo "❌ $LABELER_FILE not found!"
    exit 1
fi

echo "🏷️  Creating GitHub labels for $REPO from $LABELER_FILE"
echo ""

# Function to extract priority from comment
get_priority() {
    local line="$1"
    if [[ $line =~ \#.*\^([0-9]+) ]]; then
        echo "${BASH_REMATCH[1]}"
    else
        echo "6"  # Default to lowest priority
    fi
}

# Function to create label
create_label() {
    local name="$1"
    local priority="$2"
    local color="${PRIORITY_COLORS[$priority]}"
    local description=""

    # Set descriptions based on priority
    case $priority in
        1) description="Highest Priority - Version/Release related" ;;
        2) description="Critical Priority - Core library changes" ;;
        3) description="High Priority - Tests or configuration changes" ;;
        4) description="Medium-High Priority - Dependencies or build changes" ;;
        5) description="Medium Priority - Documentation or feature changes" ;;
        6) description="Low Priority - Component or platform specific" ;;
    esac

    echo "  Creating label: $name (priority $priority, color #$color)"

    # Try to create the label, ignore if it already exists
    if gh label create "$name" --color "$color" --description "$description" --repo "$REPO" 2>/dev/null; then
        echo "    ✅ Created successfully"
    else
        # Try to update existing label
        if gh label edit "$name" --color "$color" --description "$description" --repo "$REPO" 2>/dev/null; then
            echo "    🔄 Updated existing label"
        else
            echo "    ⚠️  Failed to create/update label"
        fi
    fi
}

# Extract label names and their priorities from labeler.yml
echo "📝 Parsing $LABELER_FILE..."

# Read the file and extract labels with their priorities
while IFS= read -r line; do
    # Skip comment lines and empty lines
    if [[ $line =~ ^[[:space:]]*# ]] || [[ -z "${line// }" ]]; then
        continue
    fi

    # Look for label definitions (lines ending with : and optionally having # ^N)
    if [[ $line =~ ^([^:]+):[[:space:]]*(#.*)?$ ]]; then
        label_name=$(echo "${BASH_REMATCH[1]}" | xargs)  # trim whitespace
        priority=$(get_priority "$line")

        # Skip if label name is empty or contains only whitespace
        if [[ -n "$label_name" && ! $label_name =~ ^[[:space:]]*$ ]]; then
            create_label "$label_name" "$priority"
        fi
    fi
done < "$LABELER_FILE"

echo ""
echo "🎉 Label creation complete!"
echo ""
echo "You can view all labels at: https://github.com/$REPO/labels"
echo ""
echo "To verify the labeler configuration will work, you can run:"
echo "gh pr create --title 'Test PR' --body 'Test PR for label verification'"
